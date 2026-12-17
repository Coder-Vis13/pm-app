import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyAuditChain } from "../src/services/auditService";
import { runSql } from "./support/sql";
import { createTask as createTaskInService } from "../src/services/taskService";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn, deleteTask } from "./support/projects";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// §5.8 (Q12, C7): a Demo Visitor's Task changes are recorded in Task History
// but not sealed into the global audit hash chain, so purging Demo Workspaces
// never cuts it. Signed-up Members' changes are sealed as before.
//
// Other test files run in parallel and may seal rows of their own, so these
// tests look up the seals for this Task's History rows directly rather than
// comparing global counts.

/** Creates a Task alone in a new Project and Section. */
async function createTask(api: TestApi, user: TestUser, title: string) {
  return createTaskIn(api, user, await createProject(api, user, `Project for ${title}`), title);
}

async function historyIds(api: TestApi, user: TestUser, taskId: string): Promise<string[]> {
  const history = await json(await api.requestAs(user, `/api/history/tasks/${taskId}`), 200);
  return history.map((row: { id: string }) => row.id);
}

/** A deleted Task is hidden from the API, so read its History ids directly. */
async function deletedTaskHistoryIds(taskId: string): Promise<string[]> {
  const { data, error } = await adminClient().from("task_history").select("id").eq("task_id", taskId);
  assert.ifError(error);
  return data!.map((row) => row.id);
}

/** The audit hash chain rows that seal any of the Task History rows `ids`. */
async function sealsFor(ids: string[]) {
  const { data, error } = await adminClient()
    .from("cryptographic_audit_log")
    .select("id, task_history_id")
    .in("task_history_id", ids);
  assert.ifError(error);
  return data!;
}

test("a Demo Visitor's Task changes are recorded in Task History but not sealed", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const project = await createProject(api, demoVisitor, "Project for Demo Visitor tasks");
  const parent = await createTaskIn(api, demoVisitor, project, "Demo Visitor parent");
  const subtask = await json(
    await api.requestAs(
      demoVisitor,
      `/api/tasks/${parent.id}/subtasks`,
      sendJson("POST", { title: "Demo Visitor subtask" })
    ),
    201
  );
  const task = await createTaskIn(api, demoVisitor, project, "Demo Visitor task");
  const edited = await json(
    await api.requestAs(
      demoVisitor,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Edited", expectedUpdatedAt: task.updated_at })
    ),
    200
  );
  const moved = await json(
    await api.requestAs(
      demoVisitor,
      `/api/tasks/${task.id}/status`,
      sendJson("PATCH", { status: "in_progress", expectedUpdatedAt: edited.updated_at })
    ),
    200
  );
  await json(await deleteTask(api, demoVisitor, moved), 204);

  // create, edit, status change and delete each add a History row
  const taskIds = await deletedTaskHistoryIds(task.id);
  assert.ok(taskIds.length >= 4, `expected 4+ Task History rows, got ${taskIds.length}`);
  const parentIds = await historyIds(api, demoVisitor, parent.id);
  const subtaskIds = await historyIds(api, demoVisitor, subtask.id);
  assert.ok(subtaskIds.length >= 1, "Task History should record the Subtask create");
  assert.deepEqual(await sealsFor([...taskIds, ...parentIds, ...subtaskIds]), []);
});

test("a signed-up Member's Task edit is sealed once and the chain stays valid", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const task = await createTask(api, member, "Member task");
  const before = await historyIds(api, member, task.id);

  await json(
    await api.requestAs(
      member,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Member task, edited", expectedUpdatedAt: task.updated_at })
    ),
    200
  );

  const added = (await historyIds(api, member, task.id)).filter((id) => !before.includes(id));
  assert.equal(added.length, 1);
  assert.equal((await sealsFor(added)).length, 1);
  const chain = await json(await api.requestAs(member, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});

test("Task writes are sealed when the caller doesn't pass the audit flag", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const { projectId, sectionId } = await createProject(api, member, "Project for Default task");

  const task = await createTaskInService({ title: "Default task", projectId, sectionId, userId: member.id });

  const ids = await historyIds(api, member, task.id);
  assert.equal((await sealsFor(ids)).length, 1);
});

test("simultaneous Task edits by signed-up Members keep the chain a single line", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const tasks = await Promise.all(
    Array.from({ length: 8 }, (_, i) => createTask(api, member, `Simultaneous task ${i}`))
  );

  // Each edit seals a link; without coordination two seals can read the same
  // chain tip and fork the chain.
  await Promise.all(
    tasks.map(async (task) =>
      json(
        await api.requestAs(
          member,
          `/api/tasks/${task.id}`,
          sendJson("PATCH", { title: `${task.title}, edited`, expectedUpdatedAt: task.updated_at })
        ),
        200
      )
    )
  );

  const chain = await json(await api.requestAs(member, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});

test("verifying the chain continues across pages and finds a broken link on a later page", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();

  // Seal at least four links, so a page size of 2 needs more than one page.
  for (const title of ["Paged A", "Paged B"]) {
    const task = await createTask(api, member, title);
    await json(
      await api.requestAs(
        member,
        `/api/tasks/${task.id}`,
        sendJson("PATCH", { title: `${title}, edited`, expectedUpdatedAt: task.updated_at })
      ),
      200
    );
  }

  const { count, error } = await adminClient().from("cryptographic_audit_log").select("id", { count: "exact", head: true });
  assert.ifError(error);
  assert.ok(count! > 2, "the chain must be longer than one page");

  assert.deepEqual(await verifyAuditChain(2), { valid: true, checked: count });

  // Tamper with the newest link's History row, which sits on the last page.
  const { output } = runSql(`
    select a.id, h.id, h.created_at::text
      from cryptographic_audit_log a join task_history h on h.id = a.task_history_id
      order by a.created_at desc, a.id desc limit 1`);
  const [auditId, historyId, createdAt] = output.split("|");
  runSql(`update task_history set created_at = created_at + interval '1 second' where id = '${historyId}'`);
  try {
    assert.deepEqual(await verifyAuditChain(2), { valid: false, checked: count! - 1, brokenAt: auditId });
  } finally {
    runSql(`update task_history set created_at = '${createdAt}' where id = '${historyId}'`);
  }
  assert.equal((await verifyAuditChain(2)).valid, true);
});

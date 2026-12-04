import { before, test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn } from "./support/projects";
import { runSql } from "./support/sql";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";
import type { Task } from "../src/types/database";

// §5.5, DM-17, DM-18 (edge cases 8, 14): the nightly expiry purge removes an
// expired Demo Visitor and everything they own, and nothing else.
//
// Other test files run in parallel with fresh anonymous users, so a short
// `p_max_age` would purge theirs too. Instead these tests age their own users
// by a century and purge with a `p_max_age` no real user can exceed.

const MAX_AGE = "99 years";

// Persona IDs (spec §5.4).
const PERSONAS = [
  "22222222-2222-2222-2222-222222222222",
  "33333333-3333-3333-3333-333333333333",
  "44444444-4444-4444-4444-444444444444",
  "55555555-5555-5555-5555-555555555555",
  "66666666-6666-6666-6666-666666666666",
];

interface DemoSetup {
  workspaceId: string;
  projectId: string;
}

async function setUpDemo(api: TestApi, demoVisitor: TestUser): Promise<DemoSetup> {
  return json(await api.requestAs(demoVisitor, "/api/demo/workspace", { method: "POST" }), 200);
}

/** Moves `users`' sign-up a century into the past, beyond `MAX_AGE`. */
function expire(...users: TestUser[]): void {
  const ids = users.map((user) => `'${user.id}'`).join(", ");
  runSql(`update auth.users set created_at = now() - interval '100 years' where id in (${ids})`);
}

/** Runs the nightly expiry purge with `MAX_AGE` and returns how many users it removed. */
function purgeExpiredDemoUsers() {
  const { output, warnings } = runSql(`select public.purge_expired_demo_users('${MAX_AGE}')`);
  return { removed: Number(output), warnings };
}

interface DemoFootprint extends DemoSetup {
  projectIds: string[];
  taskIds: string[];
}

/** Sends `path` as `user` with a JSON body and returns the JSON reply, asserting `status`. */
async function send(api: TestApi, user: TestUser, method: string, path: string, body: unknown, status: number) {
  return json(await api.requestAs(user, path, sendJson(method, body)), status);
}

/**
 * Sets up the demo and uses it the way a Demo Visitor does: edits a Task, adds
 * a Subtask, a Project of their own with a Dependency, changes Assignees,
 * comments and reads Insights. Returns every Project and Task ID involved.
 */
async function useDemo(api: TestApi, demoVisitor: TestUser): Promise<DemoFootprint> {
  const setup = await setUpDemo(api, demoVisitor);
  const atlasTasks: Task[] = await json(
    await api.requestAs(demoVisitor, `/api/tasks/project/${setup.projectId}`),
    200
  );
  // A Task the fixture assigns to the visitor.
  const [atlasTask]: Task[] = await json(await api.requestAs(demoVisitor, "/api/tasks/my"), 200);

  const edited = await send(api, demoVisitor, "PATCH", `/api/tasks/${atlasTask.id}`, {
    title: "Edited by the visitor",
    expectedUpdatedAt: atlasTask.updated_at,
  }, 200);
  await send(api, demoVisitor, "DELETE", `/api/tasks/${atlasTask.id}/assignees/${demoVisitor.id}`, {
    expectedUpdatedAt: edited.updated_at,
  }, 200);
  const subtask = await send(api, demoVisitor, "POST", `/api/tasks/${atlasTask.id}/subtasks`, {
    title: "Visitor's Subtask",
  }, 201);

  const own = await createProject(api, demoVisitor, "Visitor's own Project");
  const blocking = await createTaskIn(api, demoVisitor, own, "Blocking Task");
  const blocked = await createTaskIn(api, demoVisitor, own, "Blocked Task");
  await send(api, demoVisitor, "POST", "/api/dependencies", {
    blockingTaskId: blocking.id,
    blockedTaskId: blocked.id,
  }, 201);
  await send(api, demoVisitor, "POST", `/api/tasks/${blocked.id}/assignees`, {
    assigneeId: demoVisitor.id,
    expectedUpdatedAt: blocked.updated_at,
  }, 201);

  // No endpoint adds comments yet, so add one directly.
  const { error } = await adminClient()
    .from("task_comments")
    .insert({ task_id: atlasTask.id, user_id: demoVisitor.id, comment: "Visitor's comment" });
  assert.ifError(error);

  await json(await api.requestAs(demoVisitor, `/api/insights/projects/${setup.projectId}`), 200);

  return {
    ...setup,
    projectIds: [setup.projectId, own.projectId],
    taskIds: [...atlasTasks.map((task) => task.id), subtask.id, blocking.id, blocked.id],
  };
}

// Users this file aged but an interrupted run never purged would skew the counts below.
before(purgeExpiredDemoUsers);

/** The number of `table` rows whose `column` is `value`. */
async function countRows(table: string, column: string, value: string): Promise<number> {
  const { count, error } = await adminClient()
    .from(table)
    .select("*", { count: "exact", head: true })
    .eq(column, value);
  assert.ifError(error);
  return count!;
}

test("the purge removes an expired Demo Visitor's account and Workspace and counts them", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId } = await setUpDemo(api, demoVisitor);
  expire(demoVisitor);

  const { removed } = purgeExpiredDemoUsers();

  assert.equal(removed, 1);
  const { data: authUser } = await adminClient().auth.admin.getUserById(demoVisitor.id);
  assert.equal(authUser.user, null);
  assert.equal(await countRows("app_user", "id", demoVisitor.id), 0);
  assert.equal(await countRows("workspace", "id", workspaceId), 0);
  assert.equal(await countRows("workspace_members", "workspace_id", workspaceId), 0);
  assert.equal(await countRows("workspace_members", "user_id", demoVisitor.id), 0);
});

/** Each `column` of `table` that has rows with one of `values`, with their count. */
async function leftoverRows(table: string, columns: string[], values: string[]) {
  const leftovers: Record<string, number> = {};
  for (const column of columns) {
    const { count, error } = await adminClient()
      .from(table)
      .select("*", { count: "exact", head: true })
      .in(column, values);
    assert.ifError(error);
    if (count) leftovers[`${table}.${column}`] = count;
  }
  return leftovers;
}

test("the purge leaves no rows behind for the Demo Visitor's Projects and Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { projectIds, taskIds } = await useDemo(api, demoVisitor);
  expire(demoVisitor);

  purgeExpiredDemoUsers();

  const leftovers = {
    ...(await leftoverRows("project", ["id"], projectIds)),
    ...(await leftoverRows("project_members", ["project_id"], projectIds)),
    ...(await leftoverRows("section", ["project_id"], projectIds)),
    ...(await leftoverRows("project_insights", ["project_id"], projectIds)),
    ...(await leftoverRows("task", ["id", "project_id"], [...taskIds, ...projectIds])),
    ...(await leftoverRows("task_assignees", ["task_id"], taskIds)),
    ...(await leftoverRows("task_dependencies", ["blocking_task_id", "blocked_task_id"], taskIds)),
    ...(await leftoverRows("task_comments", ["task_id"], taskIds)),
    ...(await leftoverRows("assignee_event", ["task_id", "project_id"], [...taskIds, ...projectIds])),
    // Includes the `deleted` rows the Task delete trigger writes during the purge.
    ...(await leftoverRows("task_history", ["task_id"], taskIds)),
  };
  assert.deepEqual(leftovers, {});
});

test("after the purge no row references the Demo Visitor's user ID", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  await useDemo(api, demoVisitor);
  expire(demoVisitor);

  purgeExpiredDemoUsers();

  const ids = [demoVisitor.id];
  const leftovers = {
    ...(await leftoverRows("workspace", ["owner_user_id"], ids)),
    ...(await leftoverRows("workspace_members", ["user_id"], ids)),
    ...(await leftoverRows("project", ["created_by"], ids)),
    ...(await leftoverRows("project_members", ["user_id"], ids)),
    ...(await leftoverRows("task", ["created_by", "updated_by"], ids)),
    ...(await leftoverRows("task_assignees", ["user_id"], ids)),
    ...(await leftoverRows("task_comments", ["user_id"], ids)),
    ...(await leftoverRows("task_history", ["actor_id", "user_id"], ids)),
    ...(await leftoverRows("assignee_event", ["actor_id", "user_id"], ids)),
  };
  assert.deepEqual(leftovers, {});
});

/** What `user` sees through the API: their Workspaces, Projects, Members, Tasks and Task History. */
async function visibleData(api: TestApi, user: TestUser) {
  const get = async (path: string) => json(await api.requestAs(user, path), 200);
  const workspaces = await get("/api/workspaces");
  const projects = [];
  for (const workspace of workspaces) {
    for (const project of await get(`/api/projects/workspace/${workspace.id}`)) {
      const tasks = [];
      for (const task of await get(`/api/tasks/project/${project.id}`)) {
        tasks.push({ task, history: await get(`/api/history/tasks/${task.id}`) });
      }
      projects.push({ project, members: await get(`/api/projects/${project.id}/members`), tasks });
    }
  }
  return { workspaces, projects };
}

test("the purge keeps the Personas and their Memberships in other Demo Workspaces", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const expired = await createAnonymousUser();
  const active = await createAnonymousUser();
  await useDemo(api, expired);
  const { workspaceId } = await useDemo(api, active);
  const workspaceMembers = async () => {
    const { data, error } = await adminClient()
      .from("workspace_members")
      .select("id, user_id, role")
      .eq("workspace_id", workspaceId)
      .order("id");
    assert.ifError(error);
    return data!;
  };
  const membersBefore = await workspaceMembers();
  const activeBefore = await visibleData(api, active);
  expire(expired);

  purgeExpiredDemoUsers();

  const { data: personas, error } = await adminClient().from("app_user").select("id").in("id", PERSONAS);
  assert.ifError(error);
  assert.equal(personas!.length, PERSONAS.length);
  assert.deepEqual(await workspaceMembers(), membersBefore);
  assert.deepEqual(await visibleData(api, active), activeBefore);
});

test("the purge never touches a signed-up user, however old, or a Demo Visitor younger than the limit", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const registered = await createRegisteredUser();
  const project = await createProject(api, registered, "Signed-up user's Project");
  const task = await createTaskIn(api, registered, project, "Signed-up user's Task");
  await send(api, registered, "PATCH", `/api/tasks/${task.id}`, {
    title: "Edited by the signed-up user",
    expectedUpdatedAt: task.updated_at,
  }, 200);
  const youngVisitor = await createAnonymousUser();
  await useDemo(api, youngVisitor);
  const registeredBefore = await visibleData(api, registered);
  const youngVisitorBefore = await visibleData(api, youngVisitor);
  expire(registered);

  const { removed } = purgeExpiredDemoUsers();

  assert.equal(removed, 0);
  assert.deepEqual(await visibleData(api, registered), registeredBefore);
  assert.deepEqual(await visibleData(api, youngVisitor), youngVisitorBefore);
});

test("the Audit Chain stays valid after the purge", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const registered = await createRegisteredUser();
  const project = await createProject(api, registered, "Sealed Project");
  await createTaskIn(api, registered, project, "Sealed Task");
  const demoVisitor = await createAnonymousUser();
  await useDemo(api, demoVisitor);
  expire(demoVisitor);

  purgeExpiredDemoUsers();

  const chain = await json(await api.requestAs(registered, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});

test("when purging one Demo Visitor fails, the purge warns, keeps them whole and removes the others", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const blocked = await createAnonymousUser();
  const other = await createAnonymousUser();
  const { workspaceId } = await useDemo(api, blocked);
  await useDemo(api, other);
  // A comment on a Task outside their Workspace (edge case 17) still references
  // the visitor, so deleting their `app_user` row fails.
  const registered = await createRegisteredUser();
  const project = await createProject(api, registered, "Signed-up user's Project");
  const task = await createTaskIn(api, registered, project, "Signed-up user's Task");
  const { data: comment, error } = await adminClient()
    .from("task_comments")
    .insert({ task_id: task.id, user_id: blocked.id, comment: "Comment from a Demo Visitor" })
    .select("id")
    .single();
  assert.ifError(error);
  t.after(async () => {
    await adminClient().from("task_comments").delete().eq("id", comment!.id);
    purgeExpiredDemoUsers();
  });
  const blockedBefore = await visibleData(api, blocked);
  expire(blocked, other);

  const { removed, warnings } = purgeExpiredDemoUsers();

  assert.equal(removed, 1);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], new RegExp(`skipped ${blocked.id}`));
  assert.equal(await countRows("app_user", "id", other.id), 0);
  assert.equal(await countRows("workspace", "id", workspaceId), 1);
  assert.deepEqual(await visibleData(api, blocked), blockedBefore);
});

// Edge cases 8 and 14: the purged visitor's access token is still valid until
// it expires. The frontend signs out on a 401 and shows Try the demo again.

test("a purged Demo Visitor's still-valid token is signed out instead of failing", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);
  expire(demoVisitor);
  purgeExpiredDemoUsers();

  await json(await api.requestAs(demoVisitor, "/api/demo/workspace", { method: "POST" }), 401);
  await json(await api.requestAs(demoVisitor, "/api/workspaces"), 401);
  for (const path of [`/api/workspaces/${workspaceId}`, `/api/projects/${projectId}`]) {
    const res = await api.requestAs(demoVisitor, path);
    assert.ok(res.status >= 400 && res.status < 500, `${path}: ${res.status} ${await res.text()}`);
  }
});

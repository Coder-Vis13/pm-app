import { before, test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { PERSONAS, setUpDemo } from "./support/demo";
import { json, sendAs } from "./support/http";
import { createProject, createTaskIn, listTasks } from "./support/projects";
import { runSql } from "./support/sql";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// §5.5, §5.7, DM-17, DM-18 (edge cases 8, 14): the nightly expiry purge removes
// an expired Demo Visitor and everything they own, and nothing else.
//
// Other test files run in parallel with anonymous users signed up seconds ago.
// So these tests backdate their own users' sign-up and only purge with a
// `p_max_age` of at least a day, which none of those users can exceed. Most
// backdate by a century and purge with `MAX_AGE`, which no real user exceeds.

const CENTURY = "100 years";
const MAX_AGE = "99 years";

/** Moves `users`' sign-up `age` (a Postgres interval) into the past. */
function backdateSignUp(age: string, ...users: TestUser[]): void {
  const ids = users.map((user) => `'${user.id}'`).join(", ");
  runSql(`update auth.users set created_at = now() - interval '${age}' where id in (${ids})`);
}

/**
 * Runs the nightly expiry purge with `p_max_age` set to `maxAge`, or without
 * an argument when `maxAge` is null, and returns how many users it removed.
 */
function purgeExpiredDemoUsers(maxAge: string | null = MAX_AGE) {
  const args = maxAge === null ? "" : `'${maxAge}'`;
  const { output, warnings } = runSql(`select public.purge_expired_demo_users(${args})`);
  return { removed: Number(output), warnings };
}

interface DemoFootprint {
  workspaceId: string;
  /** The Atlas Project and the Demo Visitor's own Project. */
  projectIds: string[];
}

/**
 * Sets up the demo and uses it the way a Demo Visitor does: edits a Task, adds
 * a Subtask, a Project of their own with a Dependency and a deleted Task,
 * changes Assignees, comments and reads Insights.
 */
async function useDemo(api: TestApi, demoVisitor: TestUser): Promise<DemoFootprint> {
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);
  assert.ok(projectId, "setup returns the Atlas Project");
  // A Task the fixture assigns to the Demo Visitor.
  const [atlasTask] = await json(await api.requestAs(demoVisitor, "/api/tasks/my"), 200);

  const edited = await sendAs(api, demoVisitor, "PATCH", `/api/tasks/${atlasTask.id}`, {
    title: "Edited by the Demo Visitor",
    expectedUpdatedAt: atlasTask.updated_at,
  }, 200);
  await sendAs(api, demoVisitor, "DELETE", `/api/tasks/${atlasTask.id}/assignees/${demoVisitor.id}`, {
    expectedUpdatedAt: edited.updated_at,
  }, 200);
  await sendAs(api, demoVisitor, "POST", `/api/tasks/${atlasTask.id}/subtasks`, {
    title: "Demo Visitor's Subtask",
  }, 201);

  const own = await createProject(api, demoVisitor, "Demo Visitor's own Project");
  const blocking = await createTaskIn(api, demoVisitor, own, "Blocking Task");
  const dependent = await createTaskIn(api, demoVisitor, own, "Dependent Task");
  await sendAs(api, demoVisitor, "POST", "/api/dependencies", {
    blockingTaskId: blocking.id,
    blockedTaskId: dependent.id,
  }, 201);
  await sendAs(api, demoVisitor, "POST", `/api/tasks/${dependent.id}/assignees`, {
    assigneeId: demoVisitor.id,
    expectedUpdatedAt: dependent.updated_at,
  }, 201);
  const deleted = await createTaskIn(api, demoVisitor, own, "Deleted Task");
  await sendAs(api, demoVisitor, "DELETE", `/api/tasks/${deleted.id}`, {
    expectedUpdatedAt: deleted.updated_at,
  }, 204);

  // No endpoint adds comments yet, so add one directly.
  const { error } = await adminClient()
    .from("task_comments")
    .insert({ task_id: atlasTask.id, user_id: demoVisitor.id, comment: "Demo Visitor's comment" });
  assert.ifError(error);

  await json(await api.requestAs(demoVisitor, `/api/insights/projects/${projectId}`), 200);

  return { workspaceId, projectIds: [projectId, own.projectId] };
}

/** Every Task in `projectIds`, Subtasks and soft-deleted Tasks included. */
async function taskIdsIn(projectIds: string[]): Promise<string[]> {
  const { data, error } = await adminClient().from("task").select("id").in("project_id", projectIds);
  assert.ifError(error);
  return data!.map((task) => task.id);
}

/** The number of `table` rows whose `column` is one of `values`. */
async function countRows(table: string, column: string, values: string[]): Promise<number> {
  const { count, error } = await adminClient()
    .from(table)
    .select("*", { count: "exact", head: true })
    .in(column, values);
  assert.ifError(error);
  return count!;
}

/** Each `table.column` in `columns` that has rows with one of `values`, with their count. */
async function leftoverRows(columns: string[], values: string[]) {
  const leftovers: Record<string, number> = {};
  for (const qualified of columns) {
    const [table, column] = qualified.split(".");
    const count = await countRows(table, column, values);
    if (count) leftovers[qualified] = count;
  }
  return leftovers;
}

/** Every `table.column` in `public` with a foreign key into `app_user`, read from the catalog. */
function appUserReferences(): string[] {
  const { output } = runSql(`
    select referencing.relname || '.' || attribute.attname
    from pg_constraint fk
    join pg_class referencing on referencing.oid = fk.conrelid
    join pg_attribute attribute
      on attribute.attrelid = fk.conrelid and attribute.attnum = any(fk.conkey)
    where fk.contype = 'f'
      and fk.connamespace = 'public'::regnamespace
      and fk.confrelid = 'public.app_user'::regclass
    order by 1`);
  return output.split("\n");
}

// Users this file backdated but an interrupted run never purged would skew the counts below.
before(() => purgeExpiredDemoUsers());

test("the purge removes an expired Demo Visitor's account and Workspace and counts them", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId } = await setUpDemo(api, demoVisitor);
  backdateSignUp(CENTURY, demoVisitor);

  const { removed } = purgeExpiredDemoUsers();

  assert.equal(removed, 1);
  const { data: authUser } = await adminClient().auth.admin.getUserById(demoVisitor.id);
  assert.equal(authUser.user, null);
  assert.equal(await countRows("app_user", "id", [demoVisitor.id]), 0);
  assert.equal(await countRows("workspace", "id", [workspaceId]), 0);
  assert.equal(await countRows("workspace_members", "workspace_id", [workspaceId]), 0);
  assert.equal(await countRows("workspace_members", "user_id", [demoVisitor.id]), 0);
});

test("the purge removes only Demo Visitors older than p_max_age", async () => {
  const demoVisitor = await createAnonymousUser();
  backdateSignUp("2 days", demoVisitor);

  purgeExpiredDemoUsers("3 days");
  assert.equal(await countRows("app_user", "id", [demoVisitor.id]), 1);

  purgeExpiredDemoUsers("1 day");
  assert.equal(await countRows("app_user", "id", [demoVisitor.id]), 0);
});

test("by default the purge removes Demo Visitors older than 7 days", async (t) => {
  const eightDaysOld = await createAnonymousUser();
  const sixDaysOld = await createAnonymousUser();
  backdateSignUp("8 days", eightDaysOld);
  backdateSignUp("6 days", sixDaysOld);
  t.after(() => {
    backdateSignUp(CENTURY, sixDaysOld);
    purgeExpiredDemoUsers();
  });

  purgeExpiredDemoUsers(null);

  assert.equal(await countRows("app_user", "id", [eightDaysOld.id]), 0);
  assert.equal(await countRows("app_user", "id", [sixDaysOld.id]), 1);
});

test("pg_cron runs the purge daily as the purge-expired-demo-users job", () => {
  const { output } = runSql(
    "select schedule, command from cron.job where jobname = 'purge-expired-demo-users'"
  );

  const [schedule, command] = output.split("|");
  assert.match(schedule, /^\d+ \d+ \* \* \*$/);
  assert.equal(command, "select public.purge_expired_demo_users()");
});

test("the purge leaves no rows behind for the Demo Visitor's Projects and Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { projectIds } = await useDemo(api, demoVisitor);
  const taskIds = await taskIdsIn(projectIds);
  backdateSignUp(CENTURY, demoVisitor);

  purgeExpiredDemoUsers();

  const leftovers = {
    ...(await leftoverRows(
      [
        "project.id",
        "project_members.project_id",
        "section.project_id",
        "project_insights.project_id",
        "task.project_id",
        "assignee_event.project_id",
      ],
      projectIds
    )),
    ...(await leftoverRows(
      [
        "task.id",
        "task_assignees.task_id",
        "task_dependencies.blocking_task_id",
        "task_dependencies.blocked_task_id",
        "task_comments.task_id",
        "assignee_event.task_id",
        // Includes the `deleted` rows the Task delete trigger writes during the purge.
        "task_history.task_id",
      ],
      taskIds
    )),
  };
  assert.deepEqual(leftovers, {});
});

test("after the purge no row references the Demo Visitor's user ID", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  await useDemo(api, demoVisitor);
  backdateSignUp(CENTURY, demoVisitor);

  purgeExpiredDemoUsers();

  const references = appUserReferences();
  const ticketColumns = [
    "workspace.owner_user_id",
    "project.created_by",
    "project_members.user_id",
    "task.created_by",
    "task.updated_by",
    "task_assignees.user_id",
    "task_comments.user_id",
    "task_history.actor_id",
    "task_history.user_id",
    "assignee_event.actor_id",
    "assignee_event.user_id",
  ];
  assert.deepEqual(ticketColumns.filter((column) => !references.includes(column)), []);
  assert.deepEqual(await leftoverRows(references, [demoVisitor.id]), {});
});

/** What `user` sees through the API: their Workspaces, Projects, Members, Tasks and Task History. */
async function visibleData(api: TestApi, user: TestUser) {
  const get = async (path: string) => json(await api.requestAs(user, path), 200);
  const workspaces = await get("/api/workspaces");
  const projects = [];
  for (const workspace of workspaces) {
    for (const project of await get(`/api/projects/workspace/${workspace.id}`)) {
      const tasks = [];
      for (const task of await listTasks(api, user, project.id)) {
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
  backdateSignUp(CENTURY, expired);

  purgeExpiredDemoUsers();

  assert.equal(await countRows("app_user", "id", PERSONAS), PERSONAS.length);
  assert.deepEqual(await workspaceMembers(), membersBefore);
  assert.deepEqual(await visibleData(api, active), activeBefore);
});

test("the purge never touches a signed-up user, however old, or a Demo Visitor younger than the limit", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const registered = await createRegisteredUser();
  const project = await createProject(api, registered, "Signed-up user's Project");
  const task = await createTaskIn(api, registered, project, "Signed-up user's Task");
  await sendAs(api, registered, "PATCH", `/api/tasks/${task.id}`, {
    title: "Edited by the signed-up user",
    expectedUpdatedAt: task.updated_at,
  }, 200);
  const youngVisitor = await createAnonymousUser();
  await useDemo(api, youngVisitor);
  const registeredBefore = await visibleData(api, registered);
  const youngVisitorBefore = await visibleData(api, youngVisitor);
  backdateSignUp(CENTURY, registered);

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
  backdateSignUp(CENTURY, demoVisitor);

  purgeExpiredDemoUsers();

  const chain = await json(await api.requestAs(registered, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});

test("when purging one Demo Visitor fails, the purge warns, keeps them whole and removes the others", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const unpurgeable = await createAnonymousUser();
  const other = await createAnonymousUser();
  const { workspaceId } = await useDemo(api, unpurgeable);
  await useDemo(api, other);
  // A comment on a Task outside their Workspace (edge case 17) still references
  // the Demo Visitor, so deleting their `app_user` row fails.
  const registered = await createRegisteredUser();
  const project = await createProject(api, registered, "Signed-up user's Project");
  const task = await createTaskIn(api, registered, project, "Signed-up user's Task");
  const { data: comment, error } = await adminClient()
    .from("task_comments")
    .insert({ task_id: task.id, user_id: unpurgeable.id, comment: "Comment from a Demo Visitor" })
    .select("id")
    .single();
  assert.ifError(error);
  t.after(async () => {
    await adminClient().from("task_comments").delete().eq("id", comment!.id);
    purgeExpiredDemoUsers();
  });
  const unpurgeableBefore = await visibleData(api, unpurgeable);
  backdateSignUp(CENTURY, unpurgeable, other);

  const { removed, warnings } = purgeExpiredDemoUsers();

  assert.equal(removed, 1);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], new RegExp(`skipped ${unpurgeable.id}`));
  assert.equal(await countRows("app_user", "id", [other.id]), 0);
  assert.equal(await countRows("workspace", "id", [workspaceId]), 1);
  assert.deepEqual(await visibleData(api, unpurgeable), unpurgeableBefore);
});

// Edge cases 8 and 14: the purged Demo Visitor's access token is still valid
// until it expires. The frontend signs out on a 401 and shows Try the demo again.

test("a purged Demo Visitor's still-valid token is signed out instead of failing", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);
  backdateSignUp(CENTURY, demoVisitor);
  purgeExpiredDemoUsers();

  await json(await api.requestAs(demoVisitor, "/api/demo/workspace", { method: "POST" }), 401);
  await json(await api.requestAs(demoVisitor, "/api/workspaces"), 401);
  for (const path of [`/api/workspaces/${workspaceId}`, `/api/projects/${projectId}`]) {
    const res = await api.requestAs(demoVisitor, path);
    assert.ok(res.status >= 400 && res.status < 500, `${path}: ${res.status} ${await res.text()}`);
  }
});

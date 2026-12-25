import { randomUUID } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SectionTask } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { recordReadRounds } from "./support/databaseReads";
import { json, sendAs } from "./support/http";
import { createProject, createTaskIn, type TestProject } from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

// App polish ticket 05: pages read unrelated data together, but only after the access check.

const PROJECT_ACCESS = ["project", "project_members"];
const WORKSPACE_ACCESS = ["workspace", "workspace_members"];

function sectionTasksPath({ projectId, sectionId }: Pick<TestProject, "projectId" | "sectionId">) {
  return `/api/tasks/project/${projectId}/section/${sectionId}`;
}

/** Requests `path` as `user`, returning the JSON body and the rounds of database reads it took. */
async function getWithRounds(api: TestApi, user: TestUser, path: string, status: number) {
  const { result, rounds } = await recordReadRounds(async () => json(await api.requestAs(user, path), status));
  return { body: result, rounds };
}

/** A new user who can only see `workspaceId`'s Projects through the Workspace. */
async function workspaceViewer(workspaceId: string): Promise<TestUser> {
  const member = await createRegisteredUser();
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: member.id, role: "viewer" });
  assert.ifError(error);
  return member;
}

test("a Section's Task list takes at most 3 rounds of reads, the access check first", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Section list");
  const first = await createTaskIn(api, owner, project, "First");
  const second = await createTaskIn(api, owner, project, "Second");
  await sendAs(api, owner, "POST", `/api/tasks/${first.id}/subtasks`, { title: "Subtask" }, 201);
  await sendAs(
    api,
    owner,
    "POST",
    `/api/tasks/${second.id}/assignees`,
    { assigneeId: owner.id, expectedUpdatedAt: second.updated_at },
    201
  );

  const { body, rounds } = await getWithRounds(api, owner, sectionTasksPath(project), 200);

  assert.deepEqual(
    body.map((task: SectionTask) => [task.title, task.subtaskCount, task.assignees.map((row) => row.user_id)]),
    [
      ["First", 1, []],
      ["Second", 0, [owner.id]],
    ]
  );
  assert.deepEqual(rounds[0], PROJECT_ACCESS);
  assert.ok(rounds.length <= 3, JSON.stringify(rounds));
});

test("a Section's Task list takes at most 4 rounds for someone with access only through the Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Section list through the Workspace");
  await createTaskIn(api, owner, project, "Task");
  const viewer = await workspaceViewer(project.workspaceId);

  const { body, rounds } = await getWithRounds(api, viewer, sectionTasksPath(project), 200);

  assert.deepEqual(body.map((task: SectionTask) => task.title), ["Task"]);
  assert.deepEqual(rounds.slice(0, 2), [PROJECT_ACCESS, WORKSPACE_ACCESS]);
  assert.ok(rounds.length <= 4, JSON.stringify(rounds));
});

test("without access to the Project, a Section's Task list returns 403 and reads none of its data", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Private Section list");
  await createTaskIn(api, owner, project, "Private task");
  const outsider = await createRegisteredUser();

  const { body, rounds } = await getWithRounds(api, outsider, sectionTasksPath(project), 403);

  assert.equal(body.error, "You do not have access to this project");
  assert.deepEqual(rounds, [PROJECT_ACCESS, WORKSPACE_ACCESS]);
});

test("a Section from another Project, or one that doesn't exist, returns 400 from the Section Task list", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "This Project");
  const other = await createProject(api, owner, "Other Project");
  await createTaskIn(api, owner, other, "Other task");

  for (const sectionId of [other.sectionId, randomUUID()]) {
    const path = sectionTasksPath({ projectId: project.projectId, sectionId });
    const body = await json(await api.requestAs(owner, path), 400);
    assert.equal(body.error, "Section does not belong to this project");
  }
});

test("the Workspace list reads owned Workspaces and memberships in one round", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();

  const { body, rounds } = await getWithRounds(api, user, "/api/workspaces", 200);

  assert.equal(body.length, 1);
  assert.deepEqual(rounds, [WORKSPACE_ACCESS]);
});

test("the project overview takes at most 3 rounds of reads, the access check first", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Overview");
  await createTaskIn(api, owner, project, "Task");

  const { rounds } = await getWithRounds(
    api,
    owner,
    `/api/metrics/projects/${project.projectId}/overview-core`,
    200
  );

  assert.deepEqual(rounds[0], PROJECT_ACCESS);
  assert.ok(rounds.length <= 3, JSON.stringify(rounds));
});

test("without access to the Project, the project overview returns 403 and reads none of its data", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Private overview");
  const outsider = await createRegisteredUser();

  const { body, rounds } = await getWithRounds(
    api,
    outsider,
    `/api/metrics/projects/${project.projectId}/overview-core`,
    403
  );

  assert.equal(body.error, "You do not have access to this project");
  assert.deepEqual(rounds, [PROJECT_ACCESS, WORKSPACE_ACCESS]);
});

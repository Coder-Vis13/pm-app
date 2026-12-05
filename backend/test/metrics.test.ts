import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { json } from "./support/http";
import { createEmptyProject, createSectionIn, createTaskIn, deleteTask, listTasks } from "./support/projects";
import { createRegisteredUser, type TestUser } from "./support/users";

async function overviewCore(api: TestApi, user: TestUser, projectId: string) {
  return json(await api.requestAs(user, `/api/metrics/projects/${projectId}/overview-core`), 200);
}

test("overview-core lastUpdatedAt is the Project's creation time when it has no Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId, project } = await createEmptyProject(api, user, "No tasks yet");

  const core = await overviewCore(api, user, projectId);

  assert.equal(Date.parse(core.lastUpdatedAt), Date.parse(project.created_at));
});

test("overview-core lastUpdatedAt follows the latest Task change, deletes included", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId } = await createEmptyProject(api, user, "Busy project");
  const section = await createSectionIn(api, user, projectId, "To do");

  const task = await createTaskIn(api, user, { projectId, sectionId: section.id }, "First task");
  const afterCreate = await overviewCore(api, user, projectId);
  assert.equal(Date.parse(afterCreate.lastUpdatedAt), Date.parse(task.updated_at));

  const res = await deleteTask(api, user, task);
  assert.equal(res.status, 204);
  const afterDelete = await overviewCore(api, user, projectId);
  assert.ok(
    Date.parse(afterDelete.lastUpdatedAt) > Date.parse(afterCreate.lastUpdatedAt),
    "deleting a Task counts as an update"
  );
  assert.deepEqual(await listTasks(api, user, projectId), []);
});

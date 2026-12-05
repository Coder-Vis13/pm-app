import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import {
  createEmptyProject,
  createProject,
  createSectionIn,
  createTaskIn,
  deleteSection,
  listSections,
  listTasks,
} from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

/** The position of each of `projectId`'s Sections, keyed by name. */
async function positionsByName(api: TestApi, user: TestUser, projectId: string) {
  const sections = await listSections(api, user, projectId);
  return Object.fromEntries(sections.map((section) => [section.name, section.position]));
}

test("deleting a Section with Sections after it closes the gap", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const { projectId } = await createEmptyProject(api, member, "Project for Section delete");

  const a = await createSectionIn(api, member, projectId, "A");
  await createSectionIn(api, member, projectId, "B");
  await createSectionIn(api, member, projectId, "C");

  assert.equal((await deleteSection(api, member, projectId, a.id)).status, 204);
  assert.deepEqual(await positionsByName(api, member, projectId), { B: 1, C: 2 });
});

test("a Section added after deleting the last Section takes the freed position", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const { projectId } = await createEmptyProject(api, member, "Project for re-adding a Section");

  await createSectionIn(api, member, projectId, "A");
  const b = await createSectionIn(api, member, projectId, "B");
  assert.equal((await deleteSection(api, member, projectId, b.id)).status, 204);

  await createSectionIn(api, member, projectId, "C");
  assert.deepEqual(await positionsByName(api, member, projectId), { A: 1, C: 2 });
});

test("a deleted Section keeps its row, and its Task becomes unsectioned with its History intact", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const project = await createProject(api, member, "Project for Section delete row");
  await createSectionIn(api, member, project.projectId, "Later");
  const task = await createTaskIn(api, member, project, "Task");

  assert.equal((await deleteSection(api, member, project.projectId, project.sectionId)).status, 204);

  // A deleted Section and its Task's History are hidden from the API, so read them directly.
  const admin = adminClient();
  const { data: section, error: sectionError } = await admin
    .from("section")
    .select("is_deleted, deleted_at, position")
    .eq("id", project.sectionId)
    .single();
  assert.ifError(sectionError);
  assert.equal(section.is_deleted, true);
  assert.notEqual(section.deleted_at, null);
  assert.equal(section.position, null);

  const [listed] = await listTasks(api, member, project.projectId);
  assert.equal(listed.id, task.id);
  assert.equal(listed.section_id, null);

  const { data: history, error: historyError } = await admin
    .from("task_history")
    .select("event_type, task_snapshot")
    .eq("task_id", task.id)
    .order("created_at");
  assert.ifError(historyError);
  assert.deepEqual(
    history!.map((row) => [row.event_type, row.task_snapshot.section_id]),
    [
      ["created", project.sectionId],
      ["updated", null],
    ]
  );
});

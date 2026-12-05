import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createEmptyProject } from "./support/projects";
import { runSql } from "./support/sql";
import { adminClient, createRegisteredUser } from "./support/users";

const FAILING_MEMBER_INSERT_PROJECT = "Project whose member insert fails";

/**
 * Makes every `project_members` insert for a Project named `FAILING_MEMBER_INSERT_PROJECT`
 * fail, standing in for the second write of Project creation going wrong.
 * Returns a function that removes the trigger again.
 */
function failMemberInsertsForFailingProject() {
  runSql(`
    create or replace function public.test_fail_member_insert()
     returns trigger
     language plpgsql
    as $function$
    begin
      if exists (select 1 from public.project where id = new.project_id and name = '${FAILING_MEMBER_INSERT_PROJECT}') then
        raise exception 'simulated project_members insert failure';
      end if;
      return new;
    end;
    $function$;

    create trigger test_fail_member_insert_trigger
      before insert on public.project_members
      for each row execute function public.test_fail_member_insert();
  `);
  return () =>
    runSql(`
      drop trigger if exists test_fail_member_insert_trigger on public.project_members;
      drop function if exists public.test_fail_member_insert();
    `);
}

test("when the creator's member row can't be saved, no Project is left behind", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(member, "/api/workspaces"), 200);
  t.after(failMemberInsertsForFailingProject());

  const response = await api.requestAs(
    member,
    "/api/projects",
    sendJson("POST", { name: FAILING_MEMBER_INSERT_PROJECT, workspaceId: workspace.id })
  );

  assert.equal(response.status, 500);
  // The API hides a Project its creator isn't a member of, so look directly.
  const { data, error } = await adminClient()
    .from("project")
    .select("id")
    .eq("workspace_id", workspace.id)
    .eq("name", FAILING_MEMBER_INSERT_PROJECT);
  assert.ifError(error);
  assert.deepEqual(data, []);
});

test("a created Project lists its creator as admin", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();

  const { workspaceId, project } = await createEmptyProject(api, member, "New Project");

  assert.equal(project.name, "New Project");
  assert.equal(project.workspace_id, workspaceId);
  assert.equal(project.created_by, member.id);
  const members = await json(await api.requestAs(member, `/api/projects/${project.id}/members`), 200);
  assert.deepEqual(
    members.map(({ user_id, role }: { user_id: string; role: string }) => ({ user_id, role })),
    [{ user_id: member.id, role: "admin" }]
  );
});

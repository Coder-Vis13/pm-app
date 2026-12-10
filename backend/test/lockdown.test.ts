import { test } from "node:test";
import assert from "node:assert/strict";
import { createAnonymousUser } from "./support/users";

// DM-21: the anon key ships to the browser, so the database's REST API must
// return nothing to it, with or without a demo visitor's session. Only the
// backend (service role) reads data.

// Every table in the public schema.
const tables = [
  "app_user",
  "assignee_event",
  "cryptographic_audit_log",
  "delay_cause",
  "project",
  "project_insights",
  "project_members",
  "section",
  "task",
  "task_assignees",
  "task_comments",
  "task_dependencies",
  "task_history",
  "workspace",
  "workspace_invitation",
  "workspace_invitation_send",
  "workspace_members",
];

async function restSelect(table: string, accessToken: string): Promise<unknown[]> {
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${table}?select=*`, {
    headers: {
      apikey: process.env.SUPABASE_ANON_KEY!,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  // The Invitation tables give the browser roles no privileges at all, so they answer 401 or 403.
  if (table.startsWith("workspace_invitation") && (res.status === 401 || res.status === 403)) return [];
  assert.equal(res.status, 200, `${table}: ${await res.clone().text()}`);
  return res.json();
}

for (const table of tables) {
  test(`anon-key REST request on ${table} returns no rows`, async () => {
    await createAnonymousUser(); // ensures app_user, workspace and membership rows exist

    assert.deepEqual(await restSelect(table, process.env.SUPABASE_ANON_KEY!), []);
  });

  test(`a demo visitor's REST request on ${table} returns no rows`, async () => {
    const visitor = await createAnonymousUser();

    assert.deepEqual(await restSelect(table, visitor.accessToken), []);
  });
}

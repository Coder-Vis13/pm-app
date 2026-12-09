import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "crypto";
import { startApi } from "./support/api";
import { mailerFromEnv, type Mailer } from "../src/lib/mailer";
import { json, sendJson } from "./support/http";
import { failingMailer, recordingMailer } from "./support/mailer";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// Invitations ticket 01: a Workspace Admin invites people by email.

type Result = { email: string; result: string };

// Sets up an Admin (the Workspace Owner), their Workspace and an invite helper.
// `mailer` records what the app sent unless a `custom` Mailer replaces it.
async function setup(t: { after: (fn: () => Promise<void>) => void }, custom?: Mailer) {
  const mailer = recordingMailer();
  const api = await startApi({ mailer: custom ?? mailer });
  t.after(api.close);
  const owner = await createRegisteredUser({ name: "Olive Owner" });
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const inviteAs = (user: TestUser, emails: unknown, role: string = "editor") =>
    api.requestAs(
      user,
      `/api/workspaces/${workspace.id}/invitations`,
      sendJson("POST", { emails, role })
    );
  return { api, owner, workspace, inviteAs, mailer };
}

const freshEmail = () => `new-${randomUUID()}@test.invalid`;

async function addMember(workspaceId: string, role: string) {
  const user = await createRegisteredUser();
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: user.id, role });
  assert.ifError(error);
  return user;
}

test("an Admin invites several emails and gets a result for each", async (t) => {
  const { owner, workspace, inviteAs, mailer } = await setup(t);
  const member = await addMember(workspace.id, "viewer");
  const fresh = freshEmail();

  const first = await json(await inviteAs(owner, [fresh, member.email, "not-an-email"]), 200);
  const second = await json(await inviteAs(owner, [fresh.toUpperCase()]), 200);

  const byEmail = (rows: Result[]) => Object.fromEntries(rows.map((r) => [r.email, r.result]));
  assert.deepEqual(byEmail(first.results), {
    [fresh]: "invited",
    [member.email]: "already_member",
    "not-an-email": "invalid_email",
  });
  assert.deepEqual(byEmail(second.results), { [fresh]: "already_invited" });
  // Only the new address got an email, and it names who invited whom to what.
  assert.deepEqual(mailer.sent.map((mail) => mail.to), [fresh]);
  assert.match(mailer.sent[0].text, /Olive Owner/);
  assert.ok(mailer.sent[0].text.includes(workspace.name));
});

test("mixed-case and duplicate emails are normalised to one Invitation", async (t) => {
  const { owner, workspace, inviteAs } = await setup(t);
  const email = freshEmail();

  const body = await json(await inviteAs(owner, [`  ${email.toUpperCase()} `, email]), 200);

  assert.deepEqual(body.results, [{ email, result: "invited" }]);
  const { data: rows } = await adminClient()
    .from("workspace_invitation")
    .select("email, role")
    .eq("workspace_id", workspace.id);
  assert.deepEqual(rows, [{ email, role: "editor" }]);
});

test("Editors, Viewers, outsiders and anonymous callers cannot invite", async (t) => {
  const { workspace, inviteAs, mailer } = await setup(t);
  const editor = await addMember(workspace.id, "editor");
  const viewer = await addMember(workspace.id, "viewer");
  const outsider = await createRegisteredUser();
  const visitor = await createAnonymousUser();

  for (const user of [editor, viewer, outsider]) {
    assert.equal((await inviteAs(user, [freshEmail()])).status, 403);
  }
  assert.equal((await inviteAs(visitor, [freshEmail()])).status, 403);
  assert.equal(mailer.sent.length, 0);
});

test("more than 20 emails in one request is refused", async (t) => {
  const { owner, inviteAs, mailer } = await setup(t);

  const response = await inviteAs(owner, Array.from({ length: 21 }, freshEmail));

  assert.equal(response.status, 400);
  assert.equal(mailer.sent.length, 0);
});

test("a Workspace that has sent 50 invitations today gets 429", async (t) => {
  const { owner, workspace, inviteAs, mailer } = await setup(t);
  const sentAt = new Date().toISOString();
  const { error } = await adminClient()
    .from("workspace_invitation")
    .insert(
      Array.from({ length: 50 }, () => ({
        workspace_id: workspace.id,
        email: freshEmail(),
        token_hash: randomUUID(),
        invited_by: owner.id,
        last_sent_at: sentAt,
        send_count: 1,
      }))
    );
  assert.ifError(error);

  const response = await inviteAs(owner, [freshEmail()]);

  assert.equal(response.status, 429);
  assert.equal(mailer.sent.length, 0);
});

test("an expired open Invitation is re-sent, not duplicated", async (t) => {
  const { owner, workspace, inviteAs, mailer } = await setup(t);
  const email = freshEmail();
  await json(await inviteAs(owner, [email]), 200);
  const db = adminClient();
  const { error } = await db
    .from("workspace_invitation")
    .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
    .eq("workspace_id", workspace.id);
  assert.ifError(error);

  const body = await json(await inviteAs(owner, [email]), 200);

  // The spec calls this result `already_invited` ("re-sent if the open one has expired").
  assert.deepEqual(body.results, [{ email, result: "already_invited" }]);
  assert.equal(mailer.sent.length, 2);
  const { data: rows } = await db.from("workspace_invitation").select("*").eq("workspace_id", workspace.id);
  assert.equal(rows?.length, 1);
  assert.ok(new Date(rows![0].expires_at) > new Date());
  assert.equal(rows![0].send_count, 2);
});

test("a failed send keeps the Invitation and reports not_delivered", async (t) => {
  const { owner, workspace, inviteAs } = await setup(t, failingMailer());
  const email = freshEmail();

  const body = await json(await inviteAs(owner, [email]), 200);

  assert.deepEqual(body.results, [{ email, result: "not_delivered" }]);
  const { data: rows } = await adminClient()
    .from("workspace_invitation")
    .select("email, last_sent_at")
    .eq("workspace_id", workspace.id);
  assert.deepEqual(rows, [{ email, last_sent_at: null }]);
});

test("the SMTP mailer delivers the invitation to local Mailpit, naming the inviter and Workspace", async (t) => {
  const api = await startApi({ mailer: mailerFromEnv() });
  t.after(api.close);
  const owner = await createRegisteredUser({ name: "Olive Owner" });
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const email = freshEmail();

  const body = await json(
    await api.requestAs(
      owner,
      `/api/workspaces/${workspace.id}/invitations`,
      sendJson("POST", { emails: [email], role: "editor" })
    ),
    200
  );

  assert.deepEqual(body.results, [{ email, result: "invited" }]);
  const search = await fetch(
    `http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`
  );
  const { messages } = await search.json();
  assert.equal(messages.length, 1);
  const message = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${messages[0].ID}`)).json();
  assert.match(message.Subject, /Olive Owner/);
  assert.ok(message.Text.includes(workspace.name));
});

test("the raw token is never stored: only its sha256 hash", async (t) => {
  const { owner, workspace, inviteAs, mailer } = await setup(t);
  await json(await inviteAs(owner, [freshEmail()]), 200);

  const token = mailer.sent[0].text.match(/\/invite\/([\w-]+)/)![1];
  const { data: rows } = await adminClient()
    .from("workspace_invitation")
    .select("token_hash")
    .eq("workspace_id", workspace.id);

  assert.deepEqual(rows, [{ token_hash: createHash("sha256").update(token).digest("hex") }]);
});

// Invitations ticket 02: the pending list, Copy link and Cancel.

const listAs = (api: { requestAs: Function }, user: TestUser, workspaceId: string) =>
  api.requestAs(user, `/api/workspaces/${workspaceId}/invitations`);
const linkAs = (api: { requestAs: Function }, user: TestUser, id: string) =>
  api.requestAs(user, `/api/invitations/${id}/link`, { method: "POST" });
const cancelAs = (api: { requestAs: Function }, user: TestUser, id: string) =>
  api.requestAs(user, `/api/invitations/${id}`, { method: "DELETE" });

test("the list shows pending, expired and not-delivered Invitations with the inviter, and no token", async (t) => {
  const { api, owner, workspace, inviteAs, mailer } = await setup(t);
  const pending = freshEmail();
  const expired = freshEmail();
  const undelivered = freshEmail();
  await json(await inviteAs(owner, [pending, expired, undelivered], "viewer"), 200);
  const db = adminClient();
  await db
    .from("workspace_invitation")
    .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
    .eq("workspace_id", workspace.id)
    .eq("email", expired);
  await db
    .from("workspace_invitation")
    .update({ last_sent_at: null })
    .eq("workspace_id", workspace.id)
    .eq("email", undelivered);

  const rows = await json(await listAs(api, owner, workspace.id), 200);

  const byEmail = Object.fromEntries(rows.map((r: any) => [r.email, r]));
  assert.equal(byEmail[pending].status, "pending");
  assert.equal(byEmail[expired].status, "expired");
  assert.equal(byEmail[undelivered].status, "not_delivered");
  assert.equal(byEmail[pending].role, "viewer");
  assert.equal(byEmail[pending].inviter_name, "Olive Owner");
  assert.ok(byEmail[pending].last_sent_at);
  const token = mailer.sent[0].text.match(/\/invite\/([\w-]+)/)![1];
  const text = JSON.stringify(rows);
  assert.ok(!text.includes(token));
  assert.ok(!text.includes("token"));
});

test("Copy link returns a link, and asking again returns a different one", async (t) => {
  const { api, owner, workspace, inviteAs } = await setup(t);
  await json(await inviteAs(owner, [freshEmail()]), 200);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);

  const first = await json(await linkAs(api, owner, row.id), 200);
  const second = await json(await linkAs(api, owner, row.id), 200);

  assert.match(first.url, /\/invite\/[\w-]+$/);
  assert.match(second.url, /\/invite\/[\w-]+$/);
  assert.notEqual(first.url, second.url);
});

test("Cancel removes the Invitation from the list and the email can be invited again", async (t) => {
  const { api, owner, workspace, inviteAs, mailer } = await setup(t);
  const email = freshEmail();
  await json(await inviteAs(owner, [email]), 200);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);

  await json(await cancelAs(api, owner, row.id), 204);

  assert.deepEqual(await json(await listAs(api, owner, workspace.id), 200), []);
  const again = await json(await inviteAs(owner, [email]), 200);
  assert.deepEqual(again.results, [{ email, result: "invited" }]);
  assert.equal(mailer.sent.length, 2);
  // A cancelled Invitation cannot be cancelled again or linked.
  assert.equal((await cancelAs(api, owner, row.id)).status, 404);
  assert.equal((await linkAs(api, owner, row.id)).status, 404);
});

test("Editors, Viewers, outsiders and anonymous callers cannot list, copy a link or cancel", async (t) => {
  const { api, owner, workspace, inviteAs } = await setup(t);
  await json(await inviteAs(owner, [freshEmail()]), 200);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);
  const editor = await addMember(workspace.id, "editor");
  const viewer = await addMember(workspace.id, "viewer");
  const outsider = await createRegisteredUser();
  const visitor = await createAnonymousUser();

  for (const user of [editor, viewer, outsider, visitor]) {
    assert.equal((await listAs(api, user, workspace.id)).status, 403);
    assert.equal((await linkAs(api, user, row.id)).status, 403);
    assert.equal((await cancelAs(api, user, row.id)).status, 403);
  }
  // Still open after all of that.
  assert.equal((await json(await listAs(api, owner, workspace.id), 200)).length, 1);
});

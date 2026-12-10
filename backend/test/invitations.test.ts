import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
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

/** Sends `count` invitation emails through the API, at most 20 addresses a request. */
async function sendInvitations(inviteAs: (emails: string[]) => Promise<Response>, count: number) {
  for (let left = count; left > 0; left -= 20) {
    await json(await inviteAs(Array.from({ length: Math.min(left, 20) }, freshEmail)), 200);
  }
}

test("a Workspace that has sent 50 invitations today gets 429", async (t) => {
  const { owner, inviteAs, mailer } = await setup(t);
  await sendInvitations((emails) => inviteAs(owner, emails), 50);

  const response = await inviteAs(owner, [freshEmail()]);

  assert.equal(response.status, 429);
  assert.equal(mailer.sent.length, 50);
});

test("parallel invite requests cannot pass the daily cap between them", async (t) => {
  const { owner, inviteAs, mailer } = await setup(t);
  await sendInvitations((emails) => inviteAs(owner, emails), 40);

  const responses = await Promise.all(
    [1, 2, 3].map(() => inviteAs(owner, Array.from({ length: 10 }, freshEmail)))
  );

  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 429, 429]);
  assert.equal(mailer.sent.length, 50);
});

test("addresses that get no email do not use up the daily cap", async (t) => {
  const { owner, inviteAs, mailer } = await setup(t);
  const invited = freshEmail();
  await json(await inviteAs(owner, [invited]), 200);
  await sendInvitations((emails) => inviteAs(owner, emails), 48);

  // One send is left: the already-invited and invalid addresses cost nothing.
  const body = await json(await inviteAs(owner, [invited, "not-an-email", freshEmail()]), 200);

  assert.deepEqual(body.results.map((r: Result) => r.result), ["already_invited", "invalid_email", "invited"]);
  assert.equal(mailer.sent.length, 50);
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

test("Copy link returns a link, and asking again returns the same one", async (t) => {
  const { api, owner, workspace, inviteAs } = await setup(t);
  await json(await inviteAs(owner, [freshEmail()]), 200);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);

  const first = await json(await linkAs(api, owner, row.id), 200);
  const second = await json(await linkAs(api, owner, row.id), 200);

  assert.match(first.url, /\/invite\/[\w-]+$/);
  assert.match(second.url, /\/invite\/[\w-]+$/);
  assert.equal(first.url, second.url);
});

test("a blank INVITATION_TOKEN_KEY counts as unset", async (t) => {
  const previous = process.env.INVITATION_TOKEN_KEY;
  delete process.env.INVITATION_TOKEN_KEY;
  t.after(async () => {
    if (previous === undefined) delete process.env.INVITATION_TOKEN_KEY;
    else process.env.INVITATION_TOKEN_KEY = previous;
  });
  const { api, owner, workspace, inviteAs, mailer } = await setup(t);
  await json(await inviteAs(owner, [freshEmail()]), 200);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);

  // Sealed under the service-role key; a blank variable must not switch keys.
  process.env.INVITATION_TOKEN_KEY = "";
  const { url } = await json(await linkAs(api, owner, row.id), 200);

  assert.ok(url.endsWith(`/invite/${mailer.sent[0].text.match(/\/invite\/([\w-]+)/)![1]}`));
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

// Invitations ticket 03: Resend.

const resendAs = (api: { requestAs: Function }, user: TestUser, id: string) =>
  api.requestAs(user, `/api/invitations/${id}/resend`, { method: "POST" });

// An Invitation sent more than a minute ago, so Resend is allowed.
async function invitedAMinuteAgo(
  setupResult: Awaited<ReturnType<typeof setup>>,
  patch: Record<string, unknown> = {}
) {
  const { api, owner, workspace, inviteAs } = setupResult;
  await json(await inviteAs(owner, [freshEmail()]), 200);
  await adminClient()
    .from("workspace_invitation")
    .update({ last_sent_at: new Date(Date.now() - 120_000).toISOString(), ...patch })
    .eq("workspace_id", workspace.id);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);
  return row;
}

const tokenHashes = async (workspaceId: string) => {
  const { data } = await adminClient()
    .from("workspace_invitation")
    .select("token_hash")
    .eq("workspace_id", workspaceId);
  return (data ?? []).map((r) => r.token_hash);
};

test("Resend emails a new link and the previous link stops working", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);
  const oldHash = createHash("sha256")
    .update(s.mailer.sent[0].text.match(/\/invite\/([\w-]+)/)![1])
    .digest("hex");
  assert.deepEqual(await tokenHashes(s.workspace.id), [oldHash]);

  await json(await resendAs(s.api, s.owner, row.id), 204);

  assert.equal(s.mailer.sent.length, 2);
  assert.equal(s.mailer.sent[1].to, row.email);
  const newToken = s.mailer.sent[1].text.match(/\/invite\/([\w-]+)/)![1];
  assert.deepEqual(await tokenHashes(s.workspace.id), [
    createHash("sha256").update(newToken).digest("hex"),
  ]);
  const [after] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  assert.ok(new Date(after.last_sent_at) > new Date(row.last_sent_at));
});

test("Copy link keeps the link that was emailed working", async (t) => {
  const { api, owner, workspace, inviteAs, mailer } = await setup(t);
  const email = freshEmail();
  await json(await inviteAs(owner, [email]), 200);
  const emailed = JSON.stringify(mailer.sent).match(/\/invite\/([\w-]+)/)![1];
  const before = await tokenHashes(workspace.id);
  const [row] = await json(await listAs(api, owner, workspace.id), 200);

  const { url } = await json(await linkAs(api, owner, row.id), 200);

  assert.ok(url.endsWith(`/invite/${emailed}`));
  assert.deepEqual(await tokenHashes(workspace.id), before);
});

test("an expired Invitation is pending again after Resend", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s, { expires_at: new Date(Date.now() - 60_000).toISOString() });
  assert.equal(row.status, "expired");

  await json(await resendAs(s.api, s.owner, row.id), 204);

  const [after] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  assert.equal(after.status, "pending");
  const days = (new Date(after.expires_at).getTime() - Date.now()) / 86_400_000;
  assert.ok(days > 6.9 && days <= 7);
});

test("a not-delivered Invitation stops showing Not delivered after a successful Resend", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s, { last_sent_at: null });
  assert.equal(row.status, "not_delivered");

  await json(await resendAs(s.api, s.owner, row.id), 204);

  const [after] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  assert.equal(after.status, "pending");
});

test("a second Resend within a minute returns 429", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);

  await json(await resendAs(s.api, s.owner, row.id), 204);
  const again = await resendAs(s.api, s.owner, row.id);

  assert.equal(again.status, 429);
  assert.equal(s.mailer.sent.length, 2);
});

test("Editors, Viewers, outsiders and anonymous callers cannot Resend", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);
  const editor = await addMember(s.workspace.id, "editor");
  const viewer = await addMember(s.workspace.id, "viewer");
  const outsider = await createRegisteredUser();
  const visitor = await createAnonymousUser();

  for (const user of [editor, viewer, outsider, visitor]) {
    assert.equal((await resendAs(s.api, user, row.id)).status, 403);
  }
  assert.equal(s.mailer.sent.length, 1);
});

test("a failed Resend returns 502, keeps the previous link and still holds the cooldown", async (t) => {
  const attempts: unknown[] = [];
  const s = await setup(t, {
    async send(mail) {
      attempts.push(mail);
      throw new Error("provider refused the message");
    },
  });
  const oldHash = randomUUID();
  const { error } = await adminClient()
    .from("workspace_invitation")
    .insert({
      workspace_id: s.workspace.id,
      email: freshEmail(),
      token_hash: oldHash,
      invited_by: s.owner.id,
      last_sent_at: new Date(Date.now() - 120_000).toISOString(),
      send_count: 1,
    });
  assert.ifError(error);
  const [row] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);

  assert.equal((await resendAs(s.api, s.owner, row.id)).status, 502);
  assert.deepEqual(await tokenHashes(s.workspace.id), [oldHash]);
  const [after] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  assert.equal(after.status, "pending");
  assert.equal(after.last_sent_at, row.last_sent_at, "nothing was sent, so the Sent time is unchanged");

  assert.equal((await resendAs(s.api, s.owner, row.id)).status, 429);
  assert.equal(attempts.length, 1);
});

test("a failed Resend of a never-delivered Invitation leaves it Not delivered", async (t) => {
  const s = await setup(t, failingMailer());
  const oldHash = randomUUID();
  const { error } = await adminClient()
    .from("workspace_invitation")
    .insert({
      workspace_id: s.workspace.id,
      email: freshEmail(),
      token_hash: oldHash,
      invited_by: s.owner.id,
      last_sent_at: null,
    });
  assert.ifError(error);
  const [row] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);

  assert.equal((await resendAs(s.api, s.owner, row.id)).status, 502);

  const [after] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  assert.equal(after.status, "not_delivered");
});

test("simultaneous Resends send exactly one email", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);

  const responses = await Promise.all([1, 2, 3].map(() => resendAs(s.api, s.owner, row.id)));
  const statuses = responses.map((r: { status: number }) => r.status);

  assert.deepEqual(statuses.sort(), [204, 429, 429]);
  assert.equal(s.mailer.sent.length, 2);
});

test("every Resend counts towards the 50 sends a day", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);
  await sendInvitations((emails) => s.inviteAs(s.owner, emails), 48);

  await json(await resendAs(s.api, s.owner, row.id), 204); // the 50th send

  assert.equal((await s.inviteAs(s.owner, [freshEmail()])).status, 429);
  assert.equal(s.mailer.sent.length, 50);
});

test("Resend is refused with 429 once the Workspace has sent 50 invitations today", async (t) => {
  const s = await setup(t);
  const row = await invitedAMinuteAgo(s);
  await sendInvitations((emails) => s.inviteAs(s.owner, emails), 49);

  assert.equal((await resendAs(s.api, s.owner, row.id)).status, 429);
  assert.equal(s.mailer.sent.length, 50);
});

// Invitations ticket 04: open an invite link and accept it.

type Setup = Awaited<ReturnType<typeof setup>>;

const previewOf = (s: Setup, token: string) => s.api.request(`/api/invitations/by-token/${token}`);
const acceptAs = (s: Setup, user: TestUser, token: string) =>
  s.api.requestAs(user, `/api/invitations/by-token/${token}/accept`, { method: "POST" });

/** Invites `invitee` (or a fresh address) and returns the token from the email. */
async function invitedWithToken(s: Setup, role = "editor", invitee?: { email: string }) {
  const email = invitee?.email ?? freshEmail();
  await json(await s.inviteAs(s.owner, [email], role), 200);
  const mail = s.mailer.sent[s.mailer.sent.length - 1];
  assert.equal(mail.to, email);
  return { email, token: mail.text.match(/\/invite\/([\w-]+)/)![1] };
}

const membersOf = async (s: Setup, user: TestUser = s.owner) =>
  json(await s.api.requestAs(user, `/api/workspaces/${s.workspace.id}/members`), 200);

test("the preview needs only the token and shows a masked email", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "viewer", invitee);
  const stranger = await invitedWithToken(s);

  const body = await json(await previewOf(s, token), 200);
  const other = await json(await previewOf(s, stranger.token), 200);

  assert.equal(body.workspaceName, s.workspace.name);
  assert.equal(body.workspaceId, s.workspace.id);
  assert.equal(body.inviterName, "Olive Owner");
  assert.equal(body.role, "viewer");
  assert.equal(body.status, "pending");
  assert.equal(body.accountExists, true);
  assert.equal(other.accountExists, false);
  assert.match(body.maskedEmail, /^.\*+@/);
  assert.ok(!JSON.stringify(body).includes(invitee.email));
  assert.ok(!JSON.stringify(body).includes(invitee.email.split("@")[0]));
  assert.equal((await previewOf(s, "no-such-token")).status, 404);
});

test("accepting joins with the invited Role and no Project memberships", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "viewer", invitee);

  const body = await json(await acceptAs(s, invitee, token), 200);

  assert.deepEqual(body, { workspaceId: s.workspace.id });
  const members = await membersOf(s);
  const joined = members.find((m: { user_id: string }) => m.user_id === invitee.id);
  assert.equal(joined?.role, "viewer");
  const { data: projectRows } = await adminClient()
    .from("project_members")
    .select("id")
    .eq("user_id", invitee.id);
  assert.deepEqual(projectRows, []);
  assert.equal((await json(await previewOf(s, token), 200)).status, "used");
});

test("the wrong account and anonymous callers get 403 and nothing changes", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "editor", invitee);
  const other = await createRegisteredUser();
  const visitor = await createAnonymousUser();

  assert.equal((await acceptAs(s, other, token)).status, 403);
  assert.equal((await acceptAs(s, visitor, token)).status, 403);
  assert.equal((await s.api.request(`/api/invitations/by-token/${token}/accept`, { method: "POST" })).status, 401);

  assert.equal((await json(await previewOf(s, token), 200)).status, "pending");
  assert.ok(!(await membersOf(s)).some((m: { user_id: string }) => m.user_id === other.id));
});

test("a used link: the same Member succeeds again, someone else gets 410", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "viewer", invitee);
  const other = await createRegisteredUser();
  await json(await acceptAs(s, invitee, token), 200);
  // Their Role changed since; accepting again must not put the invited one back.
  const { error } = await adminClient()
    .from("workspace_members")
    .update({ role: "admin" })
    .eq("workspace_id", s.workspace.id)
    .eq("user_id", invitee.id);
  assert.ifError(error);

  assert.deepEqual(await json(await acceptAs(s, invitee, token), 200), { workspaceId: s.workspace.id });
  assert.equal((await acceptAs(s, other, token)).status, 410);

  const members = await membersOf(s);
  assert.equal(members.find((m: { user_id: string }) => m.user_id === invitee.id).role, "admin");
  assert.ok(!members.some((m: { user_id: string }) => m.user_id === other.id));
});

test("a removed Member cannot rejoin with their used link", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "editor", invitee);
  await json(await acceptAs(s, invitee, token), 200);
  await json(
    await s.api.requestAs(s.owner, `/api/workspaces/${s.workspace.id}/members/${invitee.id}`, {
      method: "DELETE",
    }),
    204
  );

  assert.equal((await acceptAs(s, invitee, token)).status, 410);

  assert.ok(!(await membersOf(s)).some((m: { user_id: string }) => m.user_id === invitee.id));
});

test("an existing Member accepting keeps their Role", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "viewer", invitee);
  // They joined another way (as an Admin) after being invited.
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: s.workspace.id, user_id: invitee.id, role: "admin" });
  assert.ifError(error);

  assert.deepEqual(await json(await acceptAs(s, invitee, token), 200), { workspaceId: s.workspace.id });

  const members = await membersOf(s);
  const rows = members.filter((m: { user_id: string }) => m.user_id === invitee.id);
  assert.deepEqual(rows.map((m: { role: string }) => m.role), ["admin"]);
});

test("cancelled and expired links return 410, unknown tokens 404", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const cancelled = await invitedWithToken(s, "editor", invitee);
  const [row] = await json(await listAs(s.api, s.owner, s.workspace.id), 200);
  await json(await s.api.requestAs(s.owner, `/api/invitations/${row.id}`, { method: "DELETE" }), 204);
  const expiring = await invitedWithToken(s, "editor", invitee);
  const { error } = await adminClient()
    .from("workspace_invitation")
    .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
    .eq("workspace_id", s.workspace.id)
    .is("cancelled_at", null);
  assert.ifError(error);

  assert.equal((await acceptAs(s, invitee, cancelled.token)).status, 410);
  assert.equal((await acceptAs(s, invitee, expiring.token)).status, 410);
  assert.equal((await acceptAs(s, invitee, "no-such-token")).status, 404);
  assert.equal((await json(await previewOf(s, cancelled.token), 200)).status, "cancelled");
  assert.equal((await json(await previewOf(s, expiring.token), 200)).status, "expired");
  assert.ok(!(await membersOf(s)).some((m: { user_id: string }) => m.user_id === invitee.id));
});

test("simultaneous accepts by the invitee all succeed and join once", async (t) => {
  const s = await setup(t);
  const invitee = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "editor", invitee);

  const responses = await Promise.all([1, 2, 3, 4].map(() => acceptAs(s, invitee, token)));

  assert.deepEqual(responses.map((r) => r.status), [200, 200, 200, 200]);
  const members = await membersOf(s);
  assert.equal(members.filter((m: { user_id: string }) => m.user_id === invitee.id).length, 1);
});

// Invitations ticket 05: join from an invite link without an account.

const signupWith = (s: Setup, token: string, body: unknown = { name: "Nina New", password: "Sup3r-secret-pw!" }) =>
  s.api.request(`/api/invitations/by-token/${token}/signup`, sendJson("POST", body));

const anonClient = () =>
  createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** Signs in with the credentials the invitee just chose, as the browser does. */
async function signInInvitee(email: string, password = "Sup3r-secret-pw!"): Promise<TestUser> {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
  assert.ifError(error);
  return { id: data.session!.user.id, accessToken: data.session!.access_token };
}

const usersWithEmail = async (email: string) => {
  const { data, error } = await adminClient().from("app_user").select("id").eq("email", email);
  assert.ifError(error);
  return data!;
};

test("signing up from a link creates a confirmed user who can then accept and join", async (t) => {
  const s = await setup(t);
  const { email, token } = await invitedWithToken(s, "viewer");

  // The reply names the account's email: the page only has it masked and must sign in with it.
  assert.deepEqual(await json(await signupWith(s, token), 201), { email });
  const invitee = await signInInvitee(email); // would fail if unconfirmed
  const joined = await json(await acceptAs(s, invitee, token), 200);

  assert.equal(joined.workspaceId, s.workspace.id);
  const mine = await membersOf(s, invitee);
  assert.equal(mine.find((m: { user_id: string }) => m.user_id === invitee.id).role, "viewer");
  const { data: appUser } = await adminClient().from("app_user").select("name").eq("id", invitee.id).single();
  assert.equal(appUser!.name, "Nina New");
  // The new user's own "My Workspace" exists too, alongside the inviting one.
  const workspaces = await json(await s.api.requestAs(invitee, "/api/workspaces"), 200);
  assert.ok(workspaces.length >= 2);
  assert.ok(workspaces.some((w: { id: string }) => w.id === s.workspace.id));
  assert.equal(s.mailer.sent.length, 1, "no confirmation email beyond the invitation itself");
});

test("sign-up for an email that already has an account returns 409 and changes nothing", async (t) => {
  const s = await setup(t);
  const existing = await createRegisteredUser();
  const { token } = await invitedWithToken(s, "editor", existing);

  await json(await signupWith(s, token), 409);

  assert.equal((await usersWithEmail(existing.email)).length, 1);
  assert.ok(!(await membersOf(s)).some((m: { user_id: string }) => m.user_id === existing.id));
});

test("an unconfirmed account blocks inline sign-up and cannot accept (no duplicate user)", async (t) => {
  const s = await setup(t);
  const email = freshEmail();
  const password = "Sup3r-secret-pw!";
  const created = await adminClient().auth.admin.createUser({ email, password, email_confirm: false });
  assert.ifError(created.error);
  const { token } = await invitedWithToken(s, "editor", { email });

  await json(await signupWith(s, token, { name: "Squatter", password: "An0ther-pw-here!" }), 409);

  // Still exactly one user, still unconfirmed, and the old password is untouched.
  assert.equal((await usersWithEmail(email)).length, 1);
  const { data: after } = await adminClient().auth.admin.getUserById(created.data.user!.id);
  assert.ok(!after.user!.email_confirmed_at);
  const attempt = await anonClient().auth.signInWithPassword({ email, password });
  assert.ok(attempt.error, "an unconfirmed email cannot sign in, so it cannot accept");
  assert.ok(!(await membersOf(s)).some((m: { user_id: string }) => m.user_id === created.data.user!.id));
  assert.equal((await json(await previewOf(s, token), 200)).accountExists, true);
});

test("sign-up from expired, cancelled and used links returns 410, unknown tokens 404, with no auth needed", async (t) => {
  const s = await setup(t);
  const cancelled = await invitedWithToken(s);
  const expiring = await invitedWithToken(s);
  const used = await invitedWithToken(s);
  const rows = await json(await s.api.requestAs(s.owner, `/api/workspaces/${s.workspace.id}/invitations`), 200);
  const rowFor = (email: string) => rows.find((r: { email: string }) => r.email === email);
  await json(await s.api.requestAs(s.owner, `/api/invitations/${rowFor(cancelled.email).id}`, { method: "DELETE" }), 204);
  const { error } = await adminClient()
    .from("workspace_invitation")
    .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
    .eq("id", rowFor(expiring.email).id);
  assert.ifError(error);
  await json(await signupWith(s, used.token), 201);
  await json(await acceptAs(s, await signInInvitee(used.email), used.token), 200);

  for (const link of [cancelled, expiring, used]) {
    assert.equal((await signupWith(s, link.token)).status, 410);
    if (link !== used) assert.equal((await usersWithEmail(link.email)).length, 0);
  }
  assert.equal((await signupWith(s, "no-such-token")).status, 404);
});

test("sign-up validates name and password and creates no user when refused", async (t) => {
  const s = await setup(t);
  const { email, token } = await invitedWithToken(s);

  assert.equal((await signupWith(s, token, { name: "  ", password: "Sup3r-secret-pw!" })).status, 400);
  assert.equal((await signupWith(s, token, { name: "Nina" })).status, 400);
  // Password strength is Supabase's policy (the local stack accepts any), so only presence is ours.
  assert.equal((await signupWith(s, token, { name: "Nina", password: "" })).status, 400);
  assert.equal((await usersWithEmail(email)).length, 0);
});

// Invitations hygiene: the two routes that need no sign-in are rate limited per client.

test("repeated sign-up attempts from one client are rate limited", async (t) => {
  const s = await setup(t);
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 11; attempt++) {
    statuses.push((await signupWith(s, "no-such-token")).status);
  }

  assert.deepEqual(statuses, [...Array(10).fill(404), 429]);
});

test("repeated previews from one client are rate limited", async (t) => {
  const s = await setup(t);
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 61; attempt++) {
    statuses.push((await previewOf(s, "no-such-token")).status);
  }

  assert.deepEqual(statuses, [...Array(60).fill(404), 429]);
});

test("behind a proxy, each forwarded client has its own limit", async (t) => {
  const previous = process.env.TRUST_PROXY_HOPS;
  process.env.TRUST_PROXY_HOPS = "1";
  t.after(async () => {
    if (previous === undefined) delete process.env.TRUST_PROXY_HOPS;
    else process.env.TRUST_PROXY_HOPS = previous;
  });
  const s = await setup(t);
  const signupFrom = async (ip: string) =>
    (
      await s.api.request("/api/invitations/by-token/no-such-token/signup", {
        method: "POST",
        headers: { "x-forwarded-for": ip },
      })
    ).status;
  for (let attempt = 0; attempt < 10; attempt++) await signupFrom("203.0.113.1");

  assert.equal(await signupFrom("203.0.113.1"), 429);
  assert.equal(await signupFrom("203.0.113.2"), 404);
});

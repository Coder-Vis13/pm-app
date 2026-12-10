import { test } from "node:test";
import assert from "node:assert/strict";
import {
  forgetInviteToken,
  inviteSignUpErrorMessage,
  inviteSignUpInputError,
  inviteView,
  invitePath,
  maskEmail,
  rememberInviteToken,
  rememberedInviteToken,
  type InviteStorage,
} from "../src/lib/invite-page.ts";

// Invitations ticket 04: the /invite/:token page and its states.

const preview = {
  workspaceId: "w1",
  workspaceName: "Acme",
  inviterName: "Olive",
  role: "editor" as const,
  maskedEmail: "a****@x.com",
  status: "pending" as const,
  accountExists: true,
};
const registered = { user: { id: "u1", email: "alice@x.com", is_anonymous: false } };
const visitor = { user: { id: "u2", email: undefined, is_anonymous: true } };

test("a link that does not exist is invalid", () => {
  assert.equal(inviteView({ preview: null, notFound: true, session: null, memberWorkspaceIds: [] }).kind, "invalid");
});

test("a preview that failed for any other reason can be retried, not declared invalid", () => {
  assert.equal(inviteView({ preview: null, session: null, memberWorkspaceIds: [] }).kind, "unavailable");
  assert.equal(inviteView({ preview: null, notFound: false, session: registered, memberWorkspaceIds: [] }).kind, "unavailable");
});

test("expired, cancelled and used links say so, whoever opens them", () => {
  for (const status of ["expired", "cancelled", "used"] as const) {
    const view = inviteView({ preview: { ...preview, status }, session: null, memberWorkspaceIds: [] });
    assert.equal(view.kind, status);
  }
});

test("signed out, the invitee is asked to sign in", () => {
  assert.equal(inviteView({ preview, session: null, memberWorkspaceIds: [] }).kind, "sign-in");
});

test("signed in as the invited email, they can accept", () => {
  assert.equal(inviteView({ preview, session: registered, memberWorkspaceIds: [] }).kind, "accept");
});

test("signed in as another account, the page names the email the link is for", () => {
  const other = { user: { id: "u3", email: "bob@y.org", is_anonymous: false } };
  const view = inviteView({ preview, session: other, memberWorkspaceIds: [] });
  assert.deepEqual(view, { kind: "wrong-account", maskedEmail: "a****@x.com" });
});

test("a Demo Visitor is told to leave the demo", () => {
  assert.equal(inviteView({ preview, session: visitor, memberWorkspaceIds: [] }).kind, "demo");
});

test("an existing Member who reopens the link goes to the Workspace", () => {
  for (const status of ["pending", "used"] as const) {
    const view = inviteView({ preview: { ...preview, status }, session: registered, memberWorkspaceIds: ["w1"] });
    assert.deepEqual(view, { kind: "member", workspaceId: "w1" });
  }
});

test("masking keeps the first letter and the domain", () => {
  assert.equal(maskEmail("alice@x.com"), "a****@x.com");
  assert.equal(maskEmail("ab@x.com"), "a**@x.com");
  assert.equal(maskEmail("a@x.com"), "a**@x.com");
  assert.equal(invitePath("tok-1"), "/invite/tok-1");
});

test("the token survives in session storage until it is forgotten", () => {
  const data = new Map<string, string>();
  const storage: InviteStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  assert.equal(rememberedInviteToken(storage), null);
  rememberInviteToken(storage, "tok-1");
  assert.equal(rememberedInviteToken(storage), "tok-1");
  forgetInviteToken(storage);
  assert.equal(rememberedInviteToken(storage), null);
  assert.equal(rememberedInviteToken(null), null);
});

// Invitations ticket 05: inline sign-up for an invitee with no account.

test("signed out with no account for the email, the page offers inline sign-up", () => {
  const view = inviteView({ preview: { ...preview, accountExists: false }, session: null, memberWorkspaceIds: [] });
  assert.equal(view.kind, "sign-up");
});

test("signed out with an existing account (even unconfirmed), the page asks to sign in", () => {
  assert.equal(inviteView({ preview, session: null, memberWorkspaceIds: [] }).kind, "sign-in");
});

test("inline sign-up asks for a name and a password only", () => {
  assert.equal(inviteSignUpInputError({ name: " ", password: "pw" }), "Enter your name.");
  assert.equal(inviteSignUpInputError({ name: "Nina", password: "" }), "Choose a password.");
  assert.equal(inviteSignUpInputError({ name: "Nina", password: "pw" }), null);
});

test("a taken email or dead link from the sign-up call explains itself", () => {
  assert.match(inviteSignUpErrorMessage(409), /already exists/);
  assert.match(inviteSignUpErrorMessage(410), /no longer valid/);
  assert.match(inviteSignUpErrorMessage(400, "Password should be at least 6 characters."), /at least 6/);
  assert.match(inviteSignUpErrorMessage(429), /wait a few minutes/);
  assert.match(inviteSignUpErrorMessage(500), /Please try again/);
});

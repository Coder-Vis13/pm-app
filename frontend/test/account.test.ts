import { test } from "node:test";
import assert from "node:assert/strict";
import { accountDetails } from "../src/lib/account.ts";

// Auth ticket 03: the sidebar footer says who is signed in, taken from the session.

test("a registered user is shown by the name they signed up with, and their email", () => {
  const session = {
    user: { id: "u1", email: "ada@example.com", user_metadata: { name: "Ada Lovelace" } },
  };

  assert.deepEqual(accountDetails(session), {
    userId: "u1",
    name: "Ada Lovelace",
    email: "ada@example.com",
  });
});

// Same order as the signup trigger: name, then the email's local part, then "Guest".
test("without a usable name, the email's local part stands in", () => {
  for (const user_metadata of [undefined, {}, { name: "   " }, { name: 42 }]) {
    const session = { user: { id: "u1", email: "ada@example.com", user_metadata } };

    assert.equal(accountDetails(session)?.name, "ada");
  }
});

test("the name is shown without surrounding spaces", () => {
  const session = { user: { id: "u1", email: "ada@example.com", user_metadata: { name: " Ada " } } };

  assert.equal(accountDetails(session)?.name, "Ada");
});

test("with neither a name nor an email, the name is Guest", () => {
  assert.equal(accountDetails({ user: { id: "u1" } })?.name, "Guest");
});

// Owner decision: Demo Visitors get no account menu and no Sign out.
test("a Demo Visitor has no account to show", () => {
  assert.equal(accountDetails({ user: { id: "u1", is_anonymous: true } }), null);
});

test("no session has no account to show", () => {
  assert.equal(accountDetails(null), null);
});

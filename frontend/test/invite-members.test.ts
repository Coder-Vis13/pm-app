import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEmailChips,
  describeInviteResult,
  inviteButtonState,
} from "../src/lib/invite-members.ts";

// Invitations ticket 01: the Invite members dialog and its button.

test("typed or pasted text becomes lowercase email chips, without duplicates", () => {
  assert.deepEqual(
    addEmailChips(["a@x.com"], " B@X.com, a@x.com;  c@x.com\nd@x.com "),
    ["a@x.com", "b@x.com", "c@x.com", "d@x.com"]
  );
});

test("text with no addresses in it adds no chips", () => {
  assert.deepEqual(addEmailChips(["a@x.com"], " , ; "), ["a@x.com"]);
});

test("each per-email result has a plain-language description", () => {
  assert.equal(describeInviteResult("invited"), "Invitation sent");
  assert.equal(describeInviteResult("already_member"), "Already a Member of this Workspace");
  assert.equal(describeInviteResult("already_invited"), "Already invited");
  assert.equal(describeInviteResult("invalid_email"), "Not a valid email address");
  assert.equal(
    describeInviteResult("not_delivered"),
    "Invitation saved, but the email could not be sent. Copy its link from the pending list."
  );
});

test("the Invite button is for Workspace Admins and is disabled, with a tooltip, in a Demo Workspace", () => {
  assert.deepEqual(inviteButtonState({ isAdmin: true, isDemo: false }), {
    visible: true,
    disabled: false,
    tooltip: null,
  });
  assert.deepEqual(inviteButtonState({ isAdmin: true, isDemo: true }), {
    visible: true,
    disabled: true,
    tooltip: "Create an account to invite teammates",
  });
  assert.equal(inviteButtonState({ isAdmin: false, isDemo: false }).visible, false);
});

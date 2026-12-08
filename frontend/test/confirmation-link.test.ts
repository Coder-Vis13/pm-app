import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmationLinkError } from "../src/lib/confirmation-link.ts";

// Auth ticket 01: a bad confirmation link lands with Supabase's error in the
// URL hash, and the visitor is told what went wrong instead of being dropped.

test("an expired link says it expired", () => {
  const hash =
    "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";

  assert.equal(
    confirmationLinkError(hash),
    "This confirmation link has expired. Sign up again to get a new one."
  );
});

test("any other link error says the link is invalid", () => {
  const hash = "#error=unauthorized_client&error_description=Something+else+went+wrong";

  assert.equal(
    confirmationLinkError(hash),
    "This confirmation link is invalid. Sign up again to get a new one."
  );
});

test("a hash with no error is not a link error", () => {
  assert.equal(confirmationLinkError(""), null);
  assert.equal(confirmationLinkError("#"), null);
  assert.equal(confirmationLinkError("#access_token=abc&type=signup"), null);
});

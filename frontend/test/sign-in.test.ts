import { test } from "node:test";
import assert from "node:assert/strict";
import { signInErrorMessage, signInInputError } from "../src/lib/sign-in.ts";

// Auth ticket 02: what the sign-in page says when Supabase refuses.

test("wrong credentials say the email or password is wrong", () => {
  const message = signInErrorMessage({ code: "invalid_credentials" });

  assert.equal(message, "Wrong email or password.");
});

test("an unconfirmed email asks them to check their inbox", () => {
  const message = signInErrorMessage({ code: "email_not_confirmed" });

  assert.equal(
    message,
    "Confirm your email before signing in. Check your inbox for the confirmation link."
  );
});

test("network and other failures show one retryable message", () => {
  // supabase-js reports a failed fetch as an error with no code.
  for (const error of [{}, { code: "unexpected_failure" }, { code: "over_request_rate_limit" }]) {
    assert.equal(signInErrorMessage(error), "Couldn't sign you in. Please try again.");
  }
});

test("empty fields are caught before anything is sent", () => {
  const filled = { email: "ada@example.com", password: "secret123" };

  assert.equal(signInInputError({ ...filled, email: " " }), "Enter your email address.");
  assert.equal(signInInputError({ ...filled, password: "" }), "Enter your password.");
  assert.equal(signInInputError(filled), null);
});

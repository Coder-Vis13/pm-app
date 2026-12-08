import { test } from "node:test";
import assert from "node:assert/strict";
import { signUpInputError, signUpOutcome } from "../src/lib/sign-up.ts";

// Auth ticket 01: what the sign-up page shows after Supabase answers.

test("a new account means: check your email", () => {
  const outcome = signUpOutcome({
    data: { user: { identities: [{ id: "identity" }] } },
    error: null,
  });

  assert.deepEqual(outcome, { kind: "checkEmail" });
});

test("a user with no identities means the email is already registered", () => {
  // With confirmation on, Supabase hides existing accounts this way instead of erroring.
  const outcome = signUpOutcome({ data: { user: { identities: [] } }, error: null });

  assert.deepEqual(outcome, { kind: "alreadyRegistered" });
});

test("an 'already exists' error also means the email is already registered", () => {
  const outcome = signUpOutcome({
    data: { user: null },
    error: { code: "user_already_exists", message: "User already registered" },
  });

  assert.deepEqual(outcome, { kind: "alreadyRegistered" });
});

test("a weak password is explained", () => {
  const outcome = signUpOutcome({
    data: { user: null },
    error: { code: "weak_password", message: "Password should be at least 6 characters." },
  });

  assert.deepEqual(outcome, {
    kind: "error",
    message: "Password should be at least 6 characters.",
  });
});

test("an invalid email is explained", () => {
  const outcome = signUpOutcome({
    data: { user: null },
    error: { code: "email_address_invalid", message: 'Email address "x@y" is invalid' },
  });

  assert.deepEqual(outcome, { kind: "error", message: "Enter a valid email address." });
});

test("rate limits ask the visitor to wait", () => {
  for (const code of ["over_email_send_rate_limit", "over_request_rate_limit"]) {
    const outcome = signUpOutcome({
      data: { user: null },
      error: { code, message: "email rate limit exceeded" },
    });

    assert.deepEqual(outcome, {
      kind: "error",
      message: "Too many attempts. Please wait a few minutes and try again.",
    });
  }
});

test("any other error is still shown, never swallowed", () => {
  const withMessage = signUpOutcome({
    data: { user: null },
    error: { message: "Database error saving new user" },
  });
  const withoutMessage = signUpOutcome({ data: { user: null }, error: { message: "" } });

  assert.deepEqual(withMessage, { kind: "error", message: "Database error saving new user" });
  assert.deepEqual(withoutMessage, {
    kind: "error",
    message: "Couldn't create your account. Please try again.",
  });
});

test("no error and no user is not treated as success", () => {
  const outcome = signUpOutcome({ data: { user: null }, error: null });

  assert.deepEqual(outcome, {
    kind: "error",
    message: "Couldn't create your account. Please try again.",
  });
});

test("empty fields are caught before anything is sent", () => {
  const filled = { name: "Ada", email: "ada@example.com", password: "secret123" };

  assert.equal(signUpInputError({ ...filled, name: "  " }), "Enter your name.");
  assert.equal(signUpInputError({ ...filled, email: " " }), "Enter your email address.");
  assert.equal(signUpInputError({ ...filled, password: "" }), "Choose a password.");
  assert.equal(signUpInputError(filled), null);
});

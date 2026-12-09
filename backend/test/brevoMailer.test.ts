import { test } from "node:test";
import assert from "node:assert/strict";
import { brevoMailer, mailerFromEnv } from "../src/lib/mailer";

// Invitations ticket 06: production sends through Brevo's HTTP API.
// Seam: the Mailer interface, with fetch faked.

type Call = { url: string; init: RequestInit };

function fakeFetch(status: number, body = "{}") {
  const calls: Call[] = [];
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(body, { status });
  };
  return { fn: fn as typeof fetch, calls };
}

const mail = { to: "ada@example.com", subject: "You're invited", text: "Join: http://x/invite/t" };

test("sends via Brevo with the API key, Flowsight display name and the app-only sender", async () => {
  const { fn, calls } = fakeFetch(201, '{"messageId":"m1"}');
  const mailer = brevoMailer({ apiKey: "KEY-123", senderEmail: "app@example.org", fetch: fn });
  await mailer.send(mail);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(calls[0].init.method, "POST");
  assert.equal((calls[0].init.headers as Record<string, string>)["api-key"], "KEY-123");
  assert.deepEqual(JSON.parse(calls[0].init.body as string), {
    sender: { name: "Flowsight", email: "app@example.org" },
    to: [{ email: "ada@example.com" }],
    subject: mail.subject,
    textContent: mail.text,
  });
});

test("a send Brevo refuses (e.g. the daily cap) rejects, without leaking the API key", async () => {
  const { fn } = fakeFetch(429, '{"message":"daily limit reached"}');
  const mailer = brevoMailer({ apiKey: "KEY-123", senderEmail: "app@example.org", fetch: fn });
  await assert.rejects(mailer.send(mail), (err: Error) => {
    assert.match(err.message, /429/);
    assert.doesNotMatch(err.message, /KEY-123/);
    return true;
  });
});

test("a network failure rejects without leaking the API key", async () => {
  const fn = (async () => {
    throw new Error("connect ECONNRESET");
  }) as typeof fetch;
  const mailer = brevoMailer({ apiKey: "KEY-123", senderEmail: "app@example.org", fetch: fn });
  await assert.rejects(mailer.send(mail), (err: Error) => !err.message.includes("KEY-123"));
});

test("MAIL_PROVIDER=brevo selects Brevo and requires its key and sender address", () => {
  assert.throws(() => mailerFromEnv({ MAIL_PROVIDER: "brevo" }), /BREVO_API_KEY/);
  assert.throws(() => mailerFromEnv({ MAIL_PROVIDER: "brevo", BREVO_API_KEY: "k" }), /BREVO_SENDER_EMAIL/);
  assert.ok(mailerFromEnv({ MAIL_PROVIDER: "brevo", BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "a@b.c" }));
});

test("without MAIL_PROVIDER the mailer stays SMTP (Mailpit) and needs no Brevo settings", () => {
  assert.ok(mailerFromEnv({}));
});

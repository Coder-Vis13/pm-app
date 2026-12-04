import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi } from "./support/api";
import { createAnonymousUser } from "./support/users";

// DM-20: every /api/* request needs a verified Supabase access token.

test("a demo visitor's access token is accepted", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitor = await createAnonymousUser();

  const res = await api.requestAs(visitor, "/api/workspaces");

  assert.equal(res.status, 200);
});

test("X-User-Id alone is rejected with 401", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitor = await createAnonymousUser();

  const res = await api.request("/api/workspaces", { headers: { "X-User-Id": visitor.id } });

  assert.equal(res.status, 401);
});

test("a request without a token is rejected with 401", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const res = await api.request("/api/workspaces");

  assert.equal(res.status, 401);
});

test("a forged token is rejected with 401", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const attacker = await createAnonymousUser();
  const victim = await createAnonymousUser();

  // Keep the attacker's real header and signature but claim to be the victim.
  const [header, payload, signature] = attacker.accessToken.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  const forgedPayload = Buffer.from(JSON.stringify({ ...claims, sub: victim.id })).toString(
    "base64url"
  );
  const forged = { id: victim.id, accessToken: `${header}.${forgedPayload}.${signature}` };

  const res = await api.requestAs(forged, "/api/workspaces");

  assert.equal(res.status, 401);
});

test("an expired token is rejected with 401", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitor = await createAnonymousUser();

  // Move the server's clock past the token's one-hour lifetime (jwt_expiry in supabase/config.toml).
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 2 * 60 * 60 * 1000 });

  const res = await api.requestAs(visitor, "/api/workspaces");

  assert.equal(res.status, 401);
});

test("the public anon key is not accepted as an access token", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const res = await api.request("/api/workspaces", {
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}` },
  });

  assert.equal(res.status, 401);
});

test("a valid token isn't rejected with 401 when the signing keys can't be fetched", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitor = await createAnonymousUser();

  // The auth server's signing-key endpoint is unreachable...
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.includes("/.well-known/jwks.json")) {
      return Promise.reject(new TypeError("fetch failed"));
    }
    return realFetch(input, init);
  });
  // ...and any cached keys are stale (10-minute JWKS cache; the token lives an hour).
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 20 * 60 * 1000 });

  const res = await api.requestAs(visitor, "/api/workspaces");

  assert.equal(res.status, 500);
});

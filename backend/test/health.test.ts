import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi } from "./support/api";

test("GET /health returns 200", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const res = await api.request("/health");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

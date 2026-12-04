import assert from "node:assert/strict";

/** Asserts `res` has `expectedStatus` and returns its JSON body (`null` for 204). */
export async function json(res: Response, expectedStatus: number) {
  const body = res.status === 204 ? null : await res.json();
  assert.equal(res.status, expectedStatus, JSON.stringify(body));
  return body;
}

/** A `RequestInit` that sends `body` as JSON with `method`. */
export function sendJson(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { oneAtATime } from "../src/lib/one-at-a-time.ts";

// App Polish ticket 03: pressing Create twice quickly creates one Task.

test("a second press while the first is still saving does nothing", async () => {
  const run = oneAtATime();
  let saves = 0;
  let finish = () => {};
  const save = () => {
    saves++;
    return new Promise<void>((resolve) => (finish = resolve));
  };

  const first = run(save);
  await run(save);
  assert.equal(saves, 1);

  finish();
  await first;
});

test("it can be pressed again once a save has finished or failed", async () => {
  const run = oneAtATime();
  let saves = 0;

  await assert.rejects(run(async () => {
    saves++;
    throw new Error("No connection");
  }));
  await run(async () => {
    saves++;
  });

  assert.equal(saves, 2);
});

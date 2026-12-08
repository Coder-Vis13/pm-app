import { test } from "node:test";
import assert from "node:assert/strict";
import type { StatusType, TaskDep } from "../src/types/database";
import { countTasksHeldUp } from "../src/utils/graph";

// IC-6: the Tasks a Task holds up are its unfinished Dependent Tasks, direct or
// indirect, each counted once. Ticket 30 reuses the same number.

/** One Dependency per "Blocking>Dependent" pair. */
function dependencies(...pairs: string[]): TaskDep[] {
  return pairs.map((pair) => {
    const [blocking_task_id, blocked_task_id] = pair.split(">");
    return { id: pair, blocking_task_id, blocked_task_id, created_at: null };
  });
}

/** Tasks that are all To Do, except those given a Status in `statuses`. */
function tasks(ids: string, statuses: Record<string, StatusType> = {}) {
  return ids.split(" ").map((id) => ({ id, status: statuses[id] ?? ("to_do" as const) }));
}

test("direct Dependent Tasks are counted", () => {
  assert.equal(countTasksHeldUp("a", dependencies("a>b", "a>c"), tasks("a b c")), 2);
});

test("indirect Dependent Tasks, further down the chain, are counted", () => {
  const chain = dependencies("a>b", "b>c", "c>d");
  assert.equal(countTasksHeldUp("a", chain, tasks("a b c d")), 3);
});

test("a Task reachable through two chains is counted once", () => {
  const diamond = dependencies("a>b", "a>c", "b>d", "c>d");
  assert.equal(countTasksHeldUp("a", diamond, tasks("a b c d")), 3);
});

test("a Done Dependent Task is not counted, but the unfinished Tasks beyond it are", () => {
  const chain = dependencies("a>b", "b>c", "a>d");
  assert.equal(countTasksHeldUp("a", chain, tasks("a b c d", { b: "done", d: "done" })), 1);
});

test("a Task with no Dependent Tasks holds up none, even with a Blocking Task of its own", () => {
  assert.equal(countTasksHeldUp("b", dependencies("a>b"), tasks("a b")), 0);
});

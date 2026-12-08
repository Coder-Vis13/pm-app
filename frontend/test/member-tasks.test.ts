import { test } from "node:test";
import assert from "node:assert/strict";
import { assignedTo } from "../src/lib/member-tasks.ts";

// IC-5: a Focus Insight lists its Member's In Progress Tasks.

test("only the Tasks the Member is one of the Assignees on are listed", () => {
  const tasks = [{ id: "solo" }, { id: "shared" }, { id: "other" }, { id: "none" }];
  const assignees = [
    [{ user_id: "ana" }],
    [{ user_id: "ben" }, { user_id: "ana" }],
    [{ user_id: "ben" }],
    [],
  ];

  assert.deepEqual(assignedTo("ana", tasks, assignees), [
    { id: "solo" },
    { id: "shared" },
  ]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { assignedTo } from "../src/lib/member-tasks.ts";

// IC-5: a Focus Insight lists its Member's In Progress Tasks.

/** A Task paired with its Assignees. */
function withAssignees(id: string, ...users: string[]) {
  return { task: { id }, assignees: users.map((user_id) => ({ user_id })) };
}

test("only the Tasks the Member is one of the Assignees on are listed", () => {
  const tasks = [
    withAssignees("solo", "ana"),
    withAssignees("shared", "ben", "ana"),
    withAssignees("other", "ben"),
    withAssignees("none"),
  ];

  assert.deepEqual(assignedTo("ana", tasks), [{ id: "solo" }, { id: "shared" }]);
});

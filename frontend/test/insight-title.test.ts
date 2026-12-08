import { test } from "node:test";
import assert from "node:assert/strict";
import { markIfYou } from "../src/lib/insight-title.ts";

// Ticket 36: a Focus Insight about the signed-in user is marked "(you)".

test("a Focus Insight about the signed-in user is marked after their name", () => {
  const insight = { entity_type: "user", entity_id: "me" } as const;

  assert.equal(markIfYou("Guest", insight, "me"), "Guest (you)");
});

test("another Member's Focus Insight is not marked", () => {
  const insight = { entity_type: "user", entity_id: "priya" } as const;

  assert.equal(markIfYou("Priya Shah", insight, "me"), "Priya Shah");
});

test("a Task's Insight is never marked", () => {
  const insight = { entity_type: "task", entity_id: "me" } as const;

  assert.equal(
    markIfYou("Resolve payment-service integration", insight, "me"),
    "Resolve payment-service integration"
  );
});

test("nothing is marked without a signed-in user", () => {
  assert.equal(markIfYou("Member", { entity_type: "user", entity_id: null }, null), "Member");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { insightChips, activeInsightFilter } from "../src/lib/insight-chips.ts";

// Ticket 21: each Insight filter chip shows its count, as the Section tabs
// do, and a chip with nothing to show stays visible but can't be picked.

const cards = [
  { type: "waiting" as const },
  { type: "handoff" as const },
  { type: "handoff" as const },
  { type: "handoff" as const },
];

test("chips in order, each with its count", () => {
  assert.deepEqual(
    insightChips(cards).map((c) => [c.label, c.count]),
    [
      ["All", 4],
      ["Waiting", 1],
      ["Handoffs", 3],
      ["Focus", 0],
    ],
  );
});

test("a chip with no Insights is disabled; the others aren't", () => {
  const disabled = insightChips(cards).filter((c) => c.disabled).map((c) => c.id);
  assert.deepEqual(disabled, ["focus"]);
});

test("All is never disabled, even with no Insights", () => {
  const all = insightChips([]).find((c) => c.id === "all")!;
  assert.equal(all.count, 0);
  assert.equal(all.disabled, false);
});

test("a chosen filter that has emptied falls back to All", () => {
  const chips = insightChips(cards);
  assert.equal(activeInsightFilter(chips, "focus"), "all");
  assert.equal(activeInsightFilter(chips, "handoff"), "handoff");
});

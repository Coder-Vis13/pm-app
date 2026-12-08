import { test } from "node:test";
import assert from "node:assert/strict";
import { insightChips, activeInsightFilter, insightPanelView } from "../src/lib/insight-chips.ts";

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

// Ticket 24 (IC-3): the panel shows the first 4 Insights of the chosen filter
// until "Show all (N)" expands it to every one.

const many = [
  ...Array.from({ length: 3 }, (_, i) => ({ id: `w${i}`, type: "waiting" as const })),
  ...Array.from({ length: 4 }, (_, i) => ({ id: `h${i}`, type: "handoff" as const })),
  ...Array.from({ length: 2 }, (_, i) => ({ id: `f${i}`, type: "focus" as const })),
];

test("collapsed, the panel shows the first 4 Insights and offers to show all of them", () => {
  const panel = insightPanelView(many, "all", false);
  assert.deepEqual(panel.visible.map((c) => c.id), ["w0", "w1", "w2", "h0"]);
  assert.equal(panel.showAllCount, 9);
});

test("expanded, the panel shows every Insight of the chosen filter", () => {
  assert.equal(insightPanelView(many, "all", true).visible.length, 9);
  assert.deepEqual(
    insightPanelView(many, "handoff", true).visible.map((c) => c.id),
    ["h0", "h1", "h2", "h3"],
  );
});

test("a filter with 4 or fewer Insights needs no Show all toggle", () => {
  const panel = insightPanelView(many, "waiting", false);
  assert.deepEqual(panel.visible.map((c) => c.id), ["w0", "w1", "w2"]);
  assert.equal(panel.showAllCount, null);
});

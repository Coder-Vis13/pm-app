import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURES, HERO_EXPLAINER } from "../src/lib/landing-copy.ts";

// Ticket 16: the feature blocks are short, plain and in the glossary's
// vocabulary (docs/glossary.md).

test("the four feature blocks, in order", () => {
  assert.deepEqual(
    FEATURES.map((f) => f.title),
    ["Plan Projects", "Project Health", "Insights", "Task History"],
  );
});

test("each block reads at a glance: one plain sentence", () => {
  for (const { title, description } of FEATURES) {
    assert.match(description, /^[^.]+\.$/, `${title}: exactly one sentence`);
    assert.ok(description.length <= 120, `${title}: at most 120 characters`);
  }
});

test("Insights describe Focus as many In Progress Tasks, not as workload", () => {
  const text = FEATURES.find((f) => f.id === "insights")!.description;
  assert.match(text, /Members with unusually many In Progress Tasks/);
  assert.doesNotMatch(text, /juggl|workload|overload|capacity|thin/i);
});

test("Plan Projects names Dependencies, not links", () => {
  const text = FEATURES.find((f) => f.id === "plan")!.description;
  assert.match(text, /Dependencies/);
});

test("no feature uses words the glossary avoids", () => {
  for (const { title, description } of FEATURES) {
    assert.doesNotMatch(description, /\bowners?\b|audit|activity feed|changelog|\blink|relation|prerequisite/i, title);
  }
});

// Revision 4: the hero visual is an explainer, not example data.

test("the hero explainer captions a placeholder Task, then Flowsight's view", () => {
  assert.equal(HERO_EXPLAINER.before, "A status board shows");
  assert.equal(HERO_EXPLAINER.after, "Flowsight shows why");
});

test("the placeholder Task labels its own slots instead of naming a real Task", () => {
  assert.deepEqual(HERO_EXPLAINER.task, { title: "Task name", assignee: "Assignee" });
});

test("the hero explainer's three Insight lines, word for word", () => {
  assert.deepEqual(HERO_EXPLAINER.insights, [
    { type: "waiting", line: "How long it's sat idle: in total, right now, and how many times." },
    { type: "handoff", line: "How often it lost its Assignee, and how long it sat unassigned." },
    { type: "focus", line: "How many Tasks its Assignee has been working on simultaneously." },
  ]);
});

test("the hero explainer has no figures, real names or jargon", () => {
  const text = [
    HERO_EXPLAINER.before,
    HERO_EXPLAINER.after,
    HERO_EXPLAINER.task.title,
    HERO_EXPLAINER.task.assignee,
    ...HERO_EXPLAINER.insights.map((insight) => insight.line),
  ].join(" ");
  assert.doesNotMatch(text, /\d/);
  assert.doesNotMatch(text, /Atlas|idle period|stuck|ownership|\bowners?\b/i);
});

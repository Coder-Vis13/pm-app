import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURES } from "../src/lib/landing-copy.ts";

// Ticket 16: the feature blocks are short, plain and in the glossary's
// vocabulary (docs/glossary.md).

test("the four feature blocks, in order", () => {
  assert.deepEqual(
    FEATURES.map((f) => f.title),
    ["Plan Projects", "Project Health", "Insights", "Task History"],
  );
});

test("each block reads at a glance: one or two short sentences", () => {
  for (const { title, description } of FEATURES) {
    assert.ok(description.split(/(?<=\.)\s/).length <= 2, `${title}: at most two sentences`);
    assert.ok(description.length <= 160, `${title}: at most 160 characters`);
  }
});

test("Insights describe Focus as many Tasks at once, not as workload", () => {
  const text = FEATURES.find((f) => f.id === "insights")!.description;
  assert.doesNotMatch(text, /juggl|workload|overload|capacity|thin/i);
});

test("no feature uses words the glossary avoids", () => {
  for (const { title, description } of FEATURES) {
    assert.doesNotMatch(description, /\bowners?\b|audit|activity feed|changelog/i, title);
  }
});

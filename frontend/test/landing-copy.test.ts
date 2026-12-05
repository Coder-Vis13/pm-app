import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURES } from "../src/lib/landing-copy.ts";

// Ticket 16: the feature blocks use the glossary's vocabulary
// (docs/glossary.md) and describe what the app actually does.

const feature = (title: string) => {
  const found = FEATURES.find((f) => f.title === title);
  assert.ok(found, `feature "${title}"`);
  return found.description;
};

test("the four feature blocks, in order", () => {
  assert.deepEqual(
    FEATURES.map((f) => f.title),
    ["Projects, Sections & Dependencies", "Project Health", "Insights", "Task History & Activity"],
  );
});

test("Project Health names everything the Health Score counts", () => {
  const text = feature("Project Health");
  for (const term of ["Waiting", "Blocked", "Overdue", "Open Dependenc", "Progress"]) {
    assert.ok(text.includes(term), `mentions ${term}`);
  }
});

test("Insights describe Focus as being spread across Tasks, not as workload", () => {
  const text = feature("Insights");
  assert.ok(text.includes("In Progress Tasks"), "mentions In Progress Tasks");
  assert.ok(text.includes("Tasks Started"), "mentions Tasks Started");
  assert.doesNotMatch(text, /juggl|workload|overload|capacity|thin/i);
});

test("no feature uses words the glossary avoids", () => {
  for (const { title, description } of FEATURES) {
    assert.doesNotMatch(description, /\bowners?\b|audit|activity feed|changelog/i, title);
  }
});

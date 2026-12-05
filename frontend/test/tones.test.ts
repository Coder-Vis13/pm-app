import { test } from "node:test";
import assert from "node:assert/strict";
import { healthTone, priorityTone, statusTone } from "../src/lib/tones.ts";

// Ticket 17: one colour language for Status, Priority and Project Health.
// Each value is a soft tinted badge (pale background, darker text) plus a dot.

function classes(value: string) {
  return value.split(/\s+/);
}

test("To Do is grey", () => {
  assert.ok(classes(statusTone("to_do").badge).includes("bg-neutral-100"));
  assert.equal(statusTone("to_do").dot, "bg-neutral-400");
});

test("In Progress is a calm blue, never the brand colour", () => {
  const tone = statusTone("in_progress");
  assert.ok(classes(tone.badge).includes("bg-blue-50"));
  assert.ok(classes(tone.badge).includes("text-blue-700"));
  assert.equal(tone.dot, "bg-blue-500");
  assert.ok(!tone.badge.includes("brand") && !tone.dot.includes("brand"));
});

test("Waiting is amber", () => {
  assert.ok(classes(statusTone("waiting").badge).includes("bg-amber-50"));
  assert.equal(statusTone("waiting").dot, "bg-amber-500");
});

test("Blocked is a clear red: red-600 dot, red-50/red-700 badge", () => {
  const tone = statusTone("blocked");
  assert.equal(tone.dot, "bg-red-600");
  assert.ok(classes(tone.badge).includes("bg-red-50"));
  assert.ok(classes(tone.badge).includes("text-red-700"));
});

test("Plain text in a tone matches its badge text", () => {
  assert.equal(statusTone("blocked").text, "text-red-700");
  assert.equal(statusTone("done").text, "text-emerald-700");
  assert.equal(statusTone("in_progress").text, "text-blue-700");
});

test("Done is green", () => {
  assert.ok(classes(statusTone("done").badge).includes("bg-emerald-50"));
  assert.equal(statusTone("done").dot, "bg-emerald-500");
});

test("Low and Medium priority share the quiet grey; High is amber; Critical is red", () => {
  assert.deepEqual(priorityTone("low"), statusTone("to_do"));
  assert.deepEqual(priorityTone("medium"), statusTone("to_do"));
  assert.deepEqual(priorityTone("high"), statusTone("waiting"));
  assert.deepEqual(priorityTone("critical"), statusTone("blocked"));
});

test("Project Health: Healthy green, At Risk amber, Critical red", () => {
  assert.deepEqual(healthTone("healthy"), statusTone("done"));
  assert.deepEqual(healthTone("at_risk"), statusTone("waiting"));
  assert.deepEqual(healthTone("critical"), statusTone("blocked"));
});

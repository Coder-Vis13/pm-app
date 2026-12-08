import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDurationOrNone, formatDurationWords } from "../src/lib/duration.ts";

// Ticket 21: durations read like a person would say them, never "440.0h".

test("in a sentence: working days from 8 hours up", () => {
  assert.equal(formatDurationWords(370.9), "46 working days");
  assert.equal(formatDurationWords(48), "6 working days");
  assert.equal(formatDurationWords(8), "1 working day");
});

test("in a sentence: hours under a working day, minutes under an hour", () => {
  assert.equal(formatDurationWords(5), "5 hours");
  assert.equal(formatDurationWords(1), "1 hour");
  assert.equal(formatDurationWords(1.4), "1 hour");
  assert.equal(formatDurationWords(0.25), "15 minutes");
  assert.equal(formatDurationWords(1 / 60), "1 minute");
});

test("in a sentence: rounds before it picks a unit", () => {
  assert.equal(formatDurationWords(7.6), "1 working day");
  assert.equal(formatDurationWords(7.4), "7 hours");
  assert.equal(formatDurationWords(0.999), "1 hour");
});

test("in a sentence: a sliver of time reads <1 minute, never 0 minutes", () => {
  assert.equal(formatDurationWords(0.004), "<1 minute");
  assert.equal(formatDurationWords(0), "<1 minute");
});

// Ticket 36: Workflow Signals and Insight cards word a duration the same way.
test("a figure on its own reads as in a sentence, and no time reads None", () => {
  assert.equal(formatDurationOrNone(989), "124 working days");
  assert.equal(formatDurationOrNone(5), "5 hours");
  assert.equal(formatDurationOrNone(0), "None");
});

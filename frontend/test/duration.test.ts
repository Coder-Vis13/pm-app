import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, formatDurationWords } from "../src/lib/duration.ts";

// Ticket 21: durations read like a person would say them, never "440.0h".

test("a short figure: working days of 8 hours, no trailing .0", () => {
  assert.equal(formatDuration(440), "55d");
  assert.equal(formatDuration(43), "5d 3h");
  assert.equal(formatDuration(5), "5h");
  assert.equal(formatDuration(5.4), "5h");
  assert.equal(formatDuration(7.6), "1d");
});

test("under an hour shows minutes; exactly zero shows 0h", () => {
  assert.equal(formatDuration(0.5), "30m");
  assert.equal(formatDuration(0), "0h");
});

test("a figure rounds before it picks a unit", () => {
  assert.equal(formatDuration(0.999), "1h");
  assert.equal(formatDuration(47.6), "6d");
});

test("a sliver of time reads <1m, never 0h", () => {
  assert.equal(formatDuration(0.004), "<1m");
});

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

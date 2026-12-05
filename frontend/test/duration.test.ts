import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, formatDurationWords } from "../src/lib/duration.ts";

// Ticket 21: durations read like a person would say them, never "440.0h".

test("a short figure: days and hours, no trailing .0", () => {
  assert.equal(formatDuration(440), "18d 8h");
  assert.equal(formatDuration(48), "2d");
  assert.equal(formatDuration(5), "5h");
  assert.equal(formatDuration(5.4), "5h");
  assert.equal(formatDuration(23.6), "1d");
});

test("under an hour shows minutes; exactly zero shows 0h", () => {
  assert.equal(formatDuration(0.5), "30m");
  assert.equal(formatDuration(0), "0h");
});

test("a figure rounds before it picks a unit", () => {
  assert.equal(formatDuration(0.999), "1h");
  assert.equal(formatDuration(47.6), "2d");
});

test("a sliver of time reads <1m, never 0h", () => {
  assert.equal(formatDuration(0.004), "<1m");
});

test("in a sentence: whole days once it's two days or more", () => {
  assert.equal(formatDurationWords(296), "12 days");
  assert.equal(formatDurationWords(440), "18 days");
  assert.equal(formatDurationWords(48), "2 days");
});

test("in a sentence: hours under two days, minutes under an hour", () => {
  assert.equal(formatDurationWords(30), "30 hours");
  assert.equal(formatDurationWords(1), "1 hour");
  assert.equal(formatDurationWords(1.4), "1 hour");
  assert.equal(formatDurationWords(0.25), "15 minutes");
  assert.equal(formatDurationWords(1 / 60), "1 minute");
});

test("in a sentence: rounds before it picks a unit", () => {
  assert.equal(formatDurationWords(47.6), "2 days");
  assert.equal(formatDurationWords(47.4), "47 hours");
  assert.equal(formatDurationWords(0.999), "1 hour");
});

test("in a sentence: a sliver of time reads <1 minute, never 0 minutes", () => {
  assert.equal(formatDurationWords(0.004), "<1 minute");
  assert.equal(formatDurationWords(0), "<1 minute");
});

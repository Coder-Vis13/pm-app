import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AUTO_SWITCHES,
  initialLens,
  lensReducer,
  shownView,
  type LensEvent,
  type LensState,
} from "../src/lib/task-lens.ts";

// Ticket 16 (revision 2): the hero's Task lens wipes from the status card to
// Flowsight's view on scroll or hover, with auto-play only as a fallback, and
// a toggle that always wins.

const run = (state: LensState, ...events: LensEvent[]) => events.reduce(lensReducer, state);

test("starts on the status card, waiting to auto-play", () => {
  const lens = initialLens(false);
  assert.equal(shownView(lens), "statusCard");
  assert.equal(lens.autoPlay, true);
});

test("under reduced motion, starts on Flowsight's view and never auto-plays", () => {
  const lens = initialLens(true);
  assert.equal(shownView(lens), "flowsight");
  assert.equal(lens.autoPlay, false);
  assert.equal(shownView(run(lens, { type: "autoTick" })), "flowsight");
});

test("hovering peeks at Flowsight's view, and leaving goes back", () => {
  const hovered = run(initialLens(false), { type: "hoverStart" });
  assert.equal(shownView(hovered), "flowsight");
  assert.equal(shownView(run(hovered, { type: "hoverEnd" })), "statusCard");
});

test("scrolling the lens into view wipes to Flowsight's view, and it stays", () => {
  const scrolled = run(initialLens(false), { type: "scrolledIntoView" });
  assert.equal(shownView(scrolled), "flowsight");
  assert.equal(shownView(run(scrolled, { type: "hoverStart" }, { type: "hoverEnd" })), "flowsight");
});

test("hover or scroll stops the auto-play fallback", () => {
  for (const type of ["hoverStart", "scrolledIntoView"] as const) {
    const engaged = run(initialLens(false), { type }, { type: "hoverEnd" });
    const before = shownView(engaged);
    assert.equal(engaged.autoPlay, false, type);
    assert.equal(shownView(run(engaged, { type: "autoTick" })), before, type);
  }
});

test("with no hover or scroll, auto-play switches views a few times, then stops", () => {
  let lens = initialLens(false);
  const seen: string[] = [];
  for (let i = 0; i < AUTO_SWITCHES + 2; i++) {
    lens = lensReducer(lens, { type: "autoTick" });
    seen.push(shownView(lens));
  }
  assert.equal(lens.autoPlay, false);
  assert.deepEqual(seen.slice(0, 2), ["flowsight", "statusCard"]);
  assert.equal(seen.at(-1), seen[AUTO_SWITCHES - 1], "no switches after the last one");
});

test("picking a view with the toggle wins over hover, scroll and auto-play", () => {
  const chosen = run(initialLens(false), { type: "choose", view: "statusCard" });
  assert.equal(chosen.autoPlay, false);
  for (const type of ["hoverStart", "scrolledIntoView", "autoTick"] as const) {
    assert.equal(shownView(run(chosen, { type })), "statusCard", type);
  }
  assert.equal(shownView(run(chosen, { type: "choose", view: "flowsight" })), "flowsight");
});

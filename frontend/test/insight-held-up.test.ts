import { test } from "node:test";
import assert from "node:assert/strict";
import { heldUpLine } from "../src/lib/insight-held-up.ts";

// IC-6: a Waiting or Handoff card says how many Tasks its Task holds up.

test("one Task held up reads in the singular", () => {
  assert.equal(heldUpLine(1), "Holds up 1 Task");
});

test("several Tasks held up read in the plural", () => {
  assert.equal(heldUpLine(3), "Holds up 3 Tasks");
});

test("there is no line when nothing is held up, or for a Focus Insight", () => {
  assert.equal(heldUpLine(0), null);
  assert.equal(heldUpLine(null), null);
  // An API without the field (mid-deploy).
  assert.equal(heldUpLine(undefined), null);
});

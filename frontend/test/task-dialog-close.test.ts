import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBackdropPress,
  listenForEscape,
} from "../src/components/task-detail-dialog/task-dialog-close.ts";

// App polish ticket 09: the task window closes with Escape or a click outside it.

function keydown(key: string) {
  return Object.assign(new Event("keydown"), { key });
}

/** Stands in for the task window; `dropdownOpen` is what it finds inside itself. */
function taskWindow(state: { dropdownOpen: boolean }) {
  return {
    querySelector: (selector: string) =>
      selector === '[aria-expanded="true"]' && state.dropdownOpen ? {} : null,
  };
}

test("Escape closes the task window", () => {
  const page = new EventTarget();
  let closed = 0;
  listenForEscape(page, taskWindow({ dropdownOpen: false }), () => closed++);

  page.dispatchEvent(keydown("Enter"));
  assert.equal(closed, 0);
  page.dispatchEvent(keydown("Escape"));
  assert.equal(closed, 1);
});

test("Escape on an open dropdown inside the window leaves the window open", () => {
  const page = new EventTarget();
  const state = { dropdownOpen: true };
  let closed = 0;
  listenForEscape(page, taskWindow(state), () => closed++);
  // The dropdown closes itself on the same key press, after this listener.
  page.addEventListener("keydown", () => (state.dropdownOpen = false), { once: true });

  page.dispatchEvent(keydown("Escape"));
  assert.equal(closed, 0);
  page.dispatchEvent(keydown("Escape"));
  assert.equal(closed, 1);
});

test("a click on the dimmed background closes the window", () => {
  const backdrop = new EventTarget();
  const press = createBackdropPress();

  press.start({ target: backdrop, currentTarget: backdrop }, taskWindow({ dropdownOpen: false }));
  assert.equal(press.isClick({ target: backdrop, currentTarget: backdrop }), true);
});

test("a click inside the window does not close it", () => {
  const backdrop = new EventTarget();
  const field = new EventTarget();
  const press = createBackdropPress();

  press.start({ target: field, currentTarget: backdrop }, taskWindow({ dropdownOpen: false }));
  assert.equal(press.isClick({ target: field, currentTarget: backdrop }), false);
});

test("a drag from inside the window onto the background does not close it", () => {
  const backdrop = new EventTarget();
  const field = new EventTarget();
  const press = createBackdropPress();

  // Selecting text and letting go outside: the browser clicks the background.
  press.start({ target: field, currentTarget: backdrop }, taskWindow({ dropdownOpen: false }));
  assert.equal(press.isClick({ target: backdrop, currentTarget: backdrop }), false);
});

test("a background click that dismisses an open dropdown leaves the window open", () => {
  const backdrop = new EventTarget();
  const press = createBackdropPress();

  press.start({ target: backdrop, currentTarget: backdrop }, taskWindow({ dropdownOpen: true }));
  assert.equal(press.isClick({ target: backdrop, currentTarget: backdrop }), false);
});

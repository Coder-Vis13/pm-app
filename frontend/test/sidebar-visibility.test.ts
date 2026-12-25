import { test } from "node:test";
import assert from "node:assert/strict";
import {
  INITIAL_SIDEBAR_VISIBILITY,
  closeDrawer,
  isSidebarOpen,
  toggleSidebarOpen,
} from "../src/components/sidebar/sidebar-visibility.ts";

// Ticket 18: below `md` the sidebar is a drawer over the page; from `md` up it
// is docked beside it.

test("the sidebar starts closed as a drawer and open when docked", () => {
  assert.equal(isSidebarOpen(INITIAL_SIDEBAR_VISIBILITY, "drawer"), false);
  assert.equal(isSidebarOpen(INITIAL_SIDEBAR_VISIBILITY, "docked"), true);
});

test("toggling the drawer leaves the docked sidebar as it was", () => {
  const opened = toggleSidebarOpen(INITIAL_SIDEBAR_VISIBILITY, "drawer");

  assert.equal(isSidebarOpen(opened, "drawer"), true);
  assert.equal(isSidebarOpen(opened, "docked"), true);
  assert.equal(isSidebarOpen(toggleSidebarOpen(opened, "drawer"), "drawer"), false);
});

test("collapsing the docked sidebar doesn't open the drawer", () => {
  const collapsed = toggleSidebarOpen(INITIAL_SIDEBAR_VISIBILITY, "docked");

  assert.equal(isSidebarOpen(collapsed, "docked"), false);
  assert.equal(isSidebarOpen(collapsed, "drawer"), false);
});

test("closing the drawer, as picking a nav item does, keeps the docked sidebar open", () => {
  const opened = toggleSidebarOpen(INITIAL_SIDEBAR_VISIBILITY, "drawer");
  const closed = closeDrawer(opened);

  assert.equal(isSidebarOpen(closed, "drawer"), false);
  assert.equal(isSidebarOpen(closed, "docked"), true);
});

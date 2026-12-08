import { test } from "node:test";
import assert from "node:assert/strict";
import { navTargetKey } from "../src/components/sidebar/sidebar-utils.ts";

// Ticket 17: the view fades in whenever the selection changes, including
// Section -> Section and Project -> Project, so each selection needs its own key.

test("two different Sections have different keys", () => {
  assert.notEqual(
    navTargetKey({ type: "section", projectId: "p1", sectionId: "s1" }),
    navTargetKey({ type: "section", projectId: "p1", sectionId: "s2" })
  );
});

test("two different Projects have different keys", () => {
  assert.notEqual(
    navTargetKey({ type: "project", projectId: "p1" }),
    navTargetKey({ type: "project", projectId: "p2" })
  );
});

test("the same selection keeps its key", () => {
  assert.equal(
    navTargetKey({ type: "section", projectId: "p1", sectionId: "s1" }),
    navTargetKey({ type: "section", projectId: "p1", sectionId: "s1" })
  );
  assert.equal(navTargetKey({ type: "home" }), navTargetKey({ type: "home" }));
});

test("Home and My Tasks have different keys", () => {
  assert.notEqual(
    navTargetKey({ type: "home" }),
    navTargetKey({ type: "my-tasks" })
  );
});

test("Workspace settings → Members has its own key", () => {
  const members = navTargetKey({ type: "workspace-members" });

  assert.equal(typeof members, "string");
  assert.notEqual(members, navTargetKey({ type: "home" }));
  assert.notEqual(members, navTargetKey({ type: "my-tasks" }));
  assert.equal(members, navTargetKey({ type: "workspace-members" }));
});

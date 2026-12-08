import { test } from "node:test";
import assert from "node:assert/strict";
import { canCreateProjects } from "../src/lib/workspace-roles.ts";

// Membership & Roles ticket 01: New project is offered only to Workspace
// Editors and Admins (the Owner's Role is always Admin).

test("Workspace Editors and Admins can create Projects", () => {
  assert.equal(canCreateProjects("editor"), true);
  assert.equal(canCreateProjects("admin"), true);
});

test("a Workspace Viewer can't create Projects", () => {
  assert.equal(canCreateProjects("viewer"), false);
});

test("an unknown Workspace Role can't create Projects", () => {
  assert.equal(canCreateProjects(undefined), false);
});

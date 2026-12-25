import { test } from "node:test";
import assert from "node:assert/strict";
import { screenAt, screenPath, type Screen } from "../src/lib/app-route.ts";

const PROJECT = "11111111-1111-4111-8111-111111111111";
const SECTION = "22222222-2222-4222-8222-222222222222";

const ADDRESSES: [string, Screen][] = [
  ["/app", { type: "home" }],
  ["/app/my-tasks", { type: "my-tasks" }],
  ["/app/members", { type: "workspace-members" }],
  [`/app/projects/${PROJECT}`, { type: "project", projectId: PROJECT }],
  [
    `/app/projects/${PROJECT}/sections/${SECTION}`,
    { type: "section", projectId: PROJECT, sectionId: SECTION },
  ],
];

for (const [path, screen] of ADDRESSES) {
  test(`${path} is the ${screen.type} screen, both ways`, () => {
    assert.equal(screenPath(screen), path);
    assert.deepEqual(screenAt(path), screen);
  });
}

test("a trailing slash opens the same screen", () => {
  assert.deepEqual(screenAt("/app/"), { type: "home" });
  assert.deepEqual(screenAt("/app/members/"), { type: "workspace-members" });
});

test("an address that names no screen is not found", () => {
  for (const path of [
    "/app/nowhere",
    "/app/members/extra",
    "/app/projects",
    "/app/projects/not-an-id",
    `/app/projects/${PROJECT}/sections`,
    `/app/projects/${PROJECT}/sections/not-an-id`,
    `/app/projects/${PROJECT}/tasks/${SECTION}`,
    `/app/projects/${PROJECT}/sections/${SECTION}/extra`,
    "/application",
  ]) {
    assert.deepEqual(screenAt(path), { type: "not-found" }, path);
  }
});

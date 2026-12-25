import { test } from "node:test";
import assert from "node:assert/strict";
import { addressState, type AddressData, type Listing } from "../src/lib/address-state.ts";

const listing = (...ids: string[]): Listing => ({ ids, isFetching: false, error: null });
const PENDING: Listing = { ids: undefined, isFetching: true, error: null };

/** Workspace "w1" holds Project "p1" with Section "s1". */
const loaded = (over: Partial<AddressData> = {}): AddressData => ({
  workspaces: listing("w1"),
  lookup: { workspaceId: undefined, error: null },
  projects: listing("p1"),
  sections: listing("s1"),
  ...over,
});

const project = (projectId: string) => ({ type: "project", projectId }) as const;
const section = (projectId: string, sectionId: string) =>
  ({ type: "section", projectId, sectionId }) as const;
const failure = (status: number) => Object.assign(new Error("nope"), { status });

test("Home, My Tasks and Members need nothing looked up", () => {
  const nothing = loaded({ workspaces: PENDING, projects: PENDING, sections: PENDING });
  for (const type of ["home", "my-tasks", "workspace-members"] as const) {
    assert.equal(addressState({ type }, nothing).status, "ok");
  }
});

test("an address that names no screen is not found", () => {
  assert.equal(addressState({ type: "not-found" }, loaded()).status, "not-found");
});

test("a Project or Section in the Workspace's lists opens", () => {
  assert.equal(addressState(project("p1"), loaded()).status, "ok");
  assert.equal(addressState(section("p1", "s1"), loaded()).status, "ok");
});

test("on a refresh it is loading, not missing, until the lists arrive", () => {
  const data = loaded({ workspaces: PENDING, projects: PENDING, sections: PENDING });
  assert.equal(addressState(project("p1"), data).status, "loading");
  assert.equal(
    addressState(section("p1", "s1"), loaded({ sections: PENDING })).status,
    "loading"
  );
});

test("a Project that doesn't exist or can't be seen is not found", () => {
  for (const status of [400, 403, 404]) {
    const data = loaded({ lookup: { workspaceId: undefined, error: failure(status) } });
    assert.equal(addressState(project("p2"), data).status, "not-found", String(status));
  }
});

test("a deleted Project is not found even if its lookup is still cached", () => {
  const data = loaded({ lookup: { workspaceId: "w1", error: null } });
  assert.equal(addressState(project("p2"), data).status, "not-found");
});

test("a Project in a Workspace the user is no longer a Member of is not found", () => {
  const data = loaded({ lookup: { workspaceId: "w9", error: null } });
  assert.equal(addressState(project("p9"), data).status, "not-found");
});

test("a Section the Project doesn't have is not found", () => {
  assert.equal(addressState(section("p1", "s9"), loaded()).status, "not-found");
});

test("a list being refetched is waited for before calling anything missing", () => {
  const data = loaded({
    lookup: { workspaceId: "w1", error: null },
    projects: { ids: ["p1"], isFetching: true, error: null },
  });
  assert.equal(addressState(project("p2"), data).status, "loading");
});

test("a server or network failure is reported, not called missing", () => {
  const error = failure(500);
  const lookup = loaded({ lookup: { workspaceId: undefined, error } });
  assert.deepEqual(addressState(project("p2"), lookup), { status: "error" });

  const sections = loaded({ sections: { ids: undefined, isFetching: false, error } });
  assert.deepEqual(addressState(section("p1", "s1"), sections), { status: "error" });
});

import { after, afterEach, before, beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import type { ViteDevServer } from "vite";
import { createViteTestServer } from "./vite-test-server.ts";

// App Polish ticket 06: pointing at, or tabbing to, a Project, Section or Task
// starts loading it. These run against a real query cache and a fake server.

const API_STUB = "\0fake-api-client";

/** Every request made, as its path (plus the Status filter, if any). */
let requests: string[] = [];
/** How the fake server answers; a test can make it fail or stall. */
let respond: (url: string) => Promise<unknown>;

let vite: ViteDevServer;
let prefetch: typeof import("../src/lib/hover-prefetch.ts");
let pageQueries: typeof import("../src/lib/page-queries.ts");
let queryClient: QueryClient;

before(async () => {
  (globalThis as Record<string, unknown>).__fakeGet = (url: string, params?: { status?: string }) => {
    requests.push(params?.status ? `${url}?status=${params.status}` : url);
    return respond(url);
  };
  vite = await createViteTestServer([
    {
      name: "fake-api-client",
      enforce: "pre",
      resolveId: (id) => (id.endsWith("/lib/api-client") ? API_STUB : null),
      load: (id) =>
        id === API_STUB
          ? [
              "export const get = (...args) => globalThis.__fakeGet(...args);",
              "export const post = get, patch = get, del = get;",
              "export class ApiError extends Error {}",
            ].join("\n")
          : null,
    },
  ]);
  prefetch = (await vite.ssrLoadModule("/src/lib/hover-prefetch.ts")) as typeof prefetch;
  pageQueries = (await vite.ssrLoadModule("/src/lib/page-queries.ts")) as typeof pageQueries;
});

after(() => vite.close());

beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout"] });
  requests = [];
  respond = async () => ({});
  // The app's settings, except that a failure isn't retried.
  queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 2 * 60 * 1000, retry: false } },
  });
});

afterEach(() => {
  queryClient.clear();
  mock.timers.reset();
});

const mouse = { pointerType: "mouse", currentTarget: { isConnected: true } };

/** An element's focus event; `byKeyboard` is what `:focus-visible` reports. */
const focus = (byKeyboard: boolean) => ({
  currentTarget: {
    isConnected: true,
    matches: (selector: string) => selector === ":focus-visible" && byKeyboard,
  },
});

/** Lets the faked requests that are under way finish. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

async function wait(ms: number) {
  mock.timers.tick(ms);
  await settle();
}

const item = (target: import("../src/lib/hover-prefetch.ts").PrefetchTarget) =>
  prefetch.prefetchHandlers(queryClient, target);

const task = (taskId: string) => item({ type: "task", taskId });

test("resting on a Task starts loading it, once, after a moment", async () => {
  task("t1").onPointerEnter(mouse);
  await wait(99);
  assert.deepEqual(requests, []);

  await wait(1);
  assert.deepEqual(requests, ["/api/tasks/t1/detail"]);
});

test("sweeping down a list of Tasks loads only the one the pointer stops on", async () => {
  for (const id of ["t1", "t2", "t3"]) {
    const handlers = task(id);
    handlers.onPointerEnter(mouse);
    await wait(30);
    handlers.onPointerLeave();
  }
  task("t4").onPointerEnter(mouse);
  await wait(100);

  assert.deepEqual(requests, ["/api/tasks/t4/detail"]);
});

test("a tap on a touch screen is not pointing", async () => {
  task("t1").onPointerEnter({ ...mouse, pointerType: "touch" });
  await wait(100);
  assert.deepEqual(requests, []);
});

test("tabbing to a Task loads it, and tabbing straight past does not", async () => {
  const passed = task("t1");
  passed.onFocus(focus(true));
  await wait(30);
  passed.onBlur();
  task("t2").onFocus(focus(true));
  await wait(100);

  assert.deepEqual(requests, ["/api/tasks/t2/detail"]);
});

test("focus that didn't come from the keyboard loads nothing", async () => {
  // e.g. a click, or focus returning to a row as the Task dialog closes.
  task("t1").onFocus(focus(false));
  await wait(100);
  assert.deepEqual(requests, []);
});

/** What opening the Task does: its dialog starts watching the same query. */
function open(taskId: string) {
  const observer = new QueryObserver(queryClient, pageQueries.taskDetailQuery(taskId));
  const stop = observer.subscribe(() => {});
  return { result: () => observer.getCurrentResult(), stop };
}

test("data already loaded and still fresh isn't requested again", async () => {
  queryClient.setQueryData(pageQueries.taskDetailQuery("t1").queryKey, {} as never);
  task("t1").onPointerEnter(mouse);
  await wait(100);
  assert.deepEqual(requests, []);
});

test("clicking before the early load finishes doesn't request the Task twice", async () => {
  let reply!: (data: unknown) => void;
  respond = () => new Promise((resolve) => (reply = resolve));
  task("t1").onPointerEnter(mouse);
  await wait(100);

  const dialog = open("t1");
  reply({ title: "Draft" });
  await settle();

  assert.deepEqual(requests, ["/api/tasks/t1/detail"]);
  assert.deepEqual(dialog.result().data, { title: "Draft" });
  dialog.stop();
});

test("a failed early load is silent, and clicking loads again", async () => {
  const logged = mock.method(console, "error", () => {});
  respond = async () => {
    throw new Error("offline");
  };
  task("t1").onPointerEnter(mouse);
  await wait(100);
  assert.equal(logged.mock.callCount(), 0);

  respond = async () => ({ title: "Draft" });
  const dialog = open("t1");
  assert.equal(dialog.result().error, null, "the old failure never shows");
  await settle();

  assert.deepEqual(dialog.result().data, { title: "Draft" });
  dialog.stop();
  logged.mock.restore();
});

test("an early load is retried like the load on click, which may join it", async () => {
  // The app's screens retry a failed load. An early one that didn't would hand
  // its first failure to a click that arrived while it was under way.
  queryClient = new QueryClient(); // as in the app, no `retry` setting
  let failures = 1;
  respond = async () => {
    if (failures-- > 0) throw new Error("blip");
    return { title: "Draft" };
  };
  task("t1").onPointerEnter(mouse);
  await wait(100);
  await wait(1000); // the first retry's delay

  assert.equal(requests.length, 2);
  assert.deepEqual(
    queryClient.getQueryData(pageQueries.taskDetailQuery("t1").queryKey),
    { title: "Draft" }
  );
});

test("resting on a Section loads its summary and its Task list", async () => {
  item({ type: "section", projectId: "p1", sectionId: "s1" }).onPointerEnter(mouse);
  await wait(100);

  assert.deepEqual(requests.sort(), [
    "/api/tasks/project/p1/section/s1",
    "/api/tasks/project/p1/section/s1/summary",
  ]);
});

test("resting on a Project loads its overview and never computes Insights", async () => {
  item({ type: "project", projectId: "p1" }).onPointerEnter(mouse);
  await wait(100);

  assert.deepEqual(requests, ["/api/metrics/projects/p1/overview-core"]);
});

const offline = async () => {
  throw new Error("offline");
};

/** The Task, loaded long enough ago to be stale. */
function loadedEarlier(taskId: string) {
  queryClient.setQueryData(
    pageQueries.taskDetailQuery(taskId).queryKey,
    { title: "Old" } as never,
    { updatedAt: Date.now() - 3 * 60 * 1000 }
  );
}

test("a failed early load leaves no error on a Task loaded earlier", async () => {
  loadedEarlier("t1");
  respond = offline;
  task("t1").onPointerEnter(mouse);
  await wait(100);
  assert.equal(requests.length, 1);

  respond = () => new Promise(() => {}); // the click's own load is under way
  const dialog = open("t1");
  assert.equal(dialog.result().error, null);
  assert.deepEqual(dialog.result().data, { title: "Old" });
  assert.equal(requests.length, 2, "the data is still stale, so it loads");
  dialog.stop();
});

test("resting on the item whose screen is open can't put an error on it", async () => {
  respond = async () => ({ title: "Draft" });
  const dialog = open("t1");
  await settle();
  await queryClient.invalidateQueries({ refetchType: "none" }); // now stale

  respond = offline;
  task("t1").onPointerEnter(mouse);
  await wait(100);

  assert.equal(dialog.result().error, null);
  assert.deepEqual(dialog.result().data, { title: "Draft" });
  dialog.stop();
});

test("a click that joins an early load still hears that it failed", async () => {
  loadedEarlier("t1");
  let fail!: (error: Error) => void;
  respond = () => new Promise((_, reject) => (fail = reject));
  task("t1").onPointerEnter(mouse);
  await wait(100);

  const dialog = open("t1");
  fail(new Error("offline"));
  await settle();

  assert.equal(requests.length, 1);
  assert.equal(dialog.result().error?.message, "offline");
  dialog.stop();
});

test("an item removed before the moment is up loads nothing", async () => {
  // Navigating or signing out removes it without the pointer ever leaving.
  const element = { isConnected: true };
  task("t1").onPointerEnter({ pointerType: "mouse", currentTarget: element });
  await wait(50);
  element.isConnected = false;
  await wait(50);

  assert.deepEqual(requests, []);
});

import { after, before, beforeEach, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import type { ViteDevServer } from "vite";
import { createViteTestServer } from "./vite-test-server.ts";

// App Polish ticket 03: a new Task is in the list, and counted, as soon as the
// server has saved it. These run against a real query cache and a fake server.

const SECTION = { projectId: "p1", sectionId: "s1" };

let vite: ViteDevServer;
let saveNewTask: (typeof import("../src/lib/save-new-task.ts"))["saveNewTask"];
let queryClient: QueryClient;
let stopWatching: (() => void)[] = [];

before(async () => {
  vite = await createViteTestServer();
  ({ saveNewTask } = await vite.ssrLoadModule("/src/lib/save-new-task.ts") as
    typeof import("../src/lib/save-new-task.ts"));
});

after(() => vite.close());

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
});

afterEach(() => {
  stopWatching.forEach((stop) => stop());
  stopWatching = [];
  queryClient.clear();
});

/** A Task as the create endpoints reply with it: no Assignees or counts. */
function savedTask(id: string, fields: object = {}) {
  return {
    id,
    title: id,
    project_id: "p1",
    section_id: "s1",
    parent_task_id: null,
    status: "to_do",
    position: 10,
    ...fields,
  } as unknown as import("../src/types/database.ts").Task;
}

/** The same Task as a list row. */
function row(id: string, fields: object = {}) {
  return { ...savedTask(id), assignees: [], dependencyCount: 0, subtaskCount: 0, ...fields };
}

const LIST = ["section-tasks", "p1", "s1", "all"];
const SUMMARY = ["section-summary", "p1", "s1"];
const DETAIL = ["task-detail", "parent"];
const SUBTASKS = ["task-subtasks", "parent"];

function summary(byStatus: object, total: number, completed: number, progressPercent: number) {
  return {
    sectionId: "s1",
    total,
    completed,
    remaining: total - completed,
    byStatus: { to_do: 0, in_progress: 0, waiting: 0, blocked: 0, done: 0, ...byStatus },
    progressPercent,
  };
}

const ids = (key: string[]) =>
  queryClient.getQueryData<{ id: string }[]>(key)?.map((task) => task.id);

test("a new Task is last in the Section's list, and counted, once it is saved", async () => {
  queryClient.setQueryData(LIST, [row("a", { position: 1 }), row("b", { position: 2, status: "done" })]);
  queryClient.setQueryData(SUMMARY, summary({ to_do: 1, done: 1 }, 2, 1, 50));

  await saveNewTask(queryClient, SECTION, async () => savedTask("new", { position: 3 }));

  assert.deepEqual(queryClient.getQueryData(LIST), [
    row("a", { position: 1 }),
    row("b", { position: 2, status: "done" }),
    row("new", { position: 3 }),
  ]);
  assert.deepEqual(queryClient.getQueryData(SUMMARY), summary({ to_do: 2, done: 1 }, 3, 1, 33));
});

test("only the Status tabs the new Task belongs to list it", async () => {
  const waiting = ["section-tasks", "p1", "s1", "waiting"];
  const toDo = ["section-tasks", "p1", "s1", "to_do"];
  queryClient.setQueryData(waiting, [row("w", { status: "waiting" })]);
  queryClient.setQueryData(toDo, []);
  queryClient.setQueryData(SUMMARY, summary({ waiting: 1 }, 1, 0, 0));

  await saveNewTask(queryClient, SECTION, async () => savedTask("new"));

  assert.deepEqual(ids(waiting), ["w"]);
  assert.deepEqual(ids(toDo), ["new"]);
  assert.deepEqual(queryClient.getQueryData(SUMMARY), summary({ waiting: 1, to_do: 1 }, 2, 0, 0));
});

test("a list or count that hasn't loaded yet is left to load in full", async () => {
  await saveNewTask(queryClient, SECTION, async () => savedTask("new"));

  assert.equal(queryClient.getQueryData(LIST), undefined);
  assert.equal(queryClient.getQueryData(SUMMARY), undefined);
});

test("the new Task goes where the server sorts it: by position, those without one last", async () => {
  queryClient.setQueryData(LIST, [
    row("first", { position: 1 }),
    row("later", { position: 5 }),
    row("unplaced", { position: null }),
  ]);

  await saveNewTask(queryClient, SECTION, async () => savedTask("new", { position: 2 }));

  assert.deepEqual(ids(LIST), ["first", "new", "later", "unplaced"]);
});

test("a new Subtask is under its parent, and in the parent's count, once it is saved", async () => {
  const assignee = { id: "ta1", task_id: "parent", user_id: "ana", app_user: { name: "Ana" } };
  const other = { ...assignee, id: "ta2", user_id: "ben" };
  queryClient.setQueryData(LIST, [row("other"), row("parent", { subtaskCount: 1 })]);
  queryClient.setQueryData(SUMMARY, summary({ to_do: 3 }, 3, 0, 0));
  queryClient.setQueryData(SUBTASKS, [row("s1")]);
  queryClient.setQueryData(DETAIL, {
    task: savedTask("parent"),
    subtasks: [row("s1")],
    assignees: [assignee, other],
    dependencyDetails: [],
  });

  await saveNewTask(queryClient, { ...SECTION, parentTaskId: "parent" }, async () =>
    savedTask("s2", { parent_task_id: "parent" })
  );

  assert.deepEqual(ids(LIST), ["other", "parent"], "Subtasks are not rows of their own");
  const rows = queryClient.getQueryData<{ subtaskCount: number }[]>(LIST)!;
  assert.deepEqual(rows.map((task) => task.subtaskCount), [0, 2]);
  assert.equal(queryClient.getQueryData<{ total: number }>(SUMMARY)?.total, 4);
  assert.deepEqual(ids(SUBTASKS), ["s1", "s2"]);

  const { subtasks } = queryClient.getQueryData<{
    subtasks: { id: string; assignees: { user_id: string }[] }[];
  }>(DETAIL)!;
  assert.deepEqual(subtasks.map((task) => task.id), ["s1", "s2"]);
  // The server gives a Subtask its parent's first Assignee, but doesn't say so.
  assert.deepEqual(subtasks[1].assignees.map((a) => a.user_id), ["ana"]);
});

/** Lets query promises and their notifications settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

/** Shows the list on screen, and returns every order of rows it has shown. */
function watchList(queryFn: () => Promise<unknown>) {
  const shown: string[] = [];
  const observer = new QueryObserver<{ id: string }[]>(queryClient, {
    queryKey: LIST,
    queryFn: queryFn as () => Promise<{ id: string }[]>,
  });
  stopWatching.push(
    observer.subscribe(({ data }) => {
      const now = data?.map((task) => task.id).join(" ") ?? "loading";
      if (now !== shown.at(-1)) shown.push(now);
    })
  );
  return shown;
}

test("the background refresh changes nothing on screen: no flicker, duplicate or reorder", async () => {
  queryClient.setQueryData(LIST, [row("a", { position: 1 })]);
  let refreshes = 0;
  const shown = watchList(async () => {
    refreshes++;
    return [row("a", { position: 1 }), row("new", { position: 2 })];
  });

  await saveNewTask(queryClient, SECTION, async () => savedTask("new", { position: 2 }));
  const added = queryClient.getQueryData(LIST);
  await settle();

  assert.equal(refreshes, 1);
  assert.equal(shown.at(-1), "a new");
  assert.ok(shown.length <= 2, `list went through ${shown.join(" | ")}`);
  assert.equal(queryClient.getQueryData(LIST), added, "the refresh matched the added row exactly");
});

test("a refetch already running when the Task is saved can't take it off the list", async () => {
  queryClient.setQueryData(LIST, [row("a", { position: 1 })]);
  const replies: ((rows: unknown[]) => void)[] = [];
  const shown = watchList(() => new Promise((resolve) => replies.push(resolve)));
  const before = [row("a", { position: 1 })];

  // One refetch starts before the save, another while it is running.
  void queryClient.invalidateQueries({ queryKey: LIST });
  await saveNewTask(queryClient, SECTION, async () => {
    void queryClient.invalidateQueries({ queryKey: LIST });
    return savedTask("new", { position: 2 });
  });
  replies[0](before);
  replies[1](before);
  await settle();
  assert.deepEqual(ids(LIST), ["a", "new"]);

  replies[2]([...before, row("new", { position: 2 })]);
  await settle();
  assert.deepEqual(ids(LIST), ["a", "new"]);
  assert.equal(shown.at(-1), "a new");
});

test("a Task that a refetch has already listed isn't added twice", async () => {
  queryClient.setQueryData(LIST, []);

  await saveNewTask(queryClient, SECTION, async () => {
    queryClient.setQueryData(LIST, [row("new")]);
    return savedTask("new");
  });

  assert.deepEqual(ids(LIST), ["new"]);
});

test("if saving fails, nothing is added and the error is passed on", async () => {
  queryClient.setQueryData(LIST, [row("a")]);
  queryClient.setQueryData(SUMMARY, summary({ to_do: 1 }, 1, 0, 0));

  await assert.rejects(
    saveNewTask(queryClient, SECTION, async () => {
      throw new Error("No connection");
    }),
    /No connection/
  );

  assert.deepEqual(ids(LIST), ["a"]);
  assert.deepEqual(queryClient.getQueryData(SUMMARY), summary({ to_do: 1 }, 1, 0, 0));
});

test("an Assignee added along with the Task is on its row", async () => {
  queryClient.setQueryData(LIST, []);
  const ana = { id: "ta1", task_id: "new", user_id: "ana" };

  await saveNewTask(queryClient, SECTION, async () => ({
    ...savedTask("new"),
    assignees: [ana],
  }));

  assert.deepEqual(queryClient.getQueryData(LIST), [row("new", { assignees: [ana] })]);
});

test("a refetch that lands during the save doesn't make the new Task count twice", async () => {
  const counted = summary({ to_do: 2 }, 2, 0, 0);
  queryClient.setQueryData(SUMMARY, summary({ to_do: 1 }, 1, 0, 0));
  let reply: (data: unknown) => void = () => {};
  void queryClient
    .fetchQuery({
      queryKey: SUMMARY,
      queryFn: () => new Promise((resolve) => (reply = resolve)),
      staleTime: 0,
    })
    .catch(() => {});

  await saveNewTask(queryClient, SECTION, async () => {
    reply(counted);
    await settle();
    return savedTask("new");
  });

  assert.deepEqual(queryClient.getQueryData(SUMMARY), counted);
});

/** A refetch that starts and finishes while the Task is being saved. */
async function refetchDuringSave(key: string[], data: unknown) {
  await queryClient.fetchQuery({ queryKey: key, queryFn: async () => data, staleTime: 0 });
}

const summaryTotal = () => queryClient.getQueryData<{ total: number }>(SUMMARY)?.total;
const subtaskCounts = () =>
  queryClient.getQueryData<{ subtaskCount: number }[]>(LIST)?.map((task) => task.subtaskCount);

test("a Section count refetched during the save that has the new Task isn't added to", async () => {
  queryClient.setQueryData(SUMMARY, summary({ to_do: 5 }, 5, 0, 0));

  await saveNewTask(queryClient, SECTION, async () => {
    await refetchDuringSave(SUMMARY, summary({ to_do: 6 }, 6, 0, 0));
    return savedTask("new");
  });

  assert.equal(summaryTotal(), 6);
});

test("a Section count refetched during the save without the new Task waits for the refresh", async () => {
  queryClient.setQueryData(SUMMARY, summary({ to_do: 5 }, 5, 0, 0));
  const shown: (number | undefined)[] = [];
  let serverTotal = 5;
  const observer = new QueryObserver<{ total: number }>(queryClient, {
    queryKey: SUMMARY,
    queryFn: async () => summary({ to_do: serverTotal }, serverTotal, 0, 0) as { total: number },
  });
  stopWatching.push(observer.subscribe(({ data }) => shown.push(data?.total)));

  await saveNewTask(queryClient, SECTION, async () => {
    await queryClient.refetchQueries({ queryKey: SUMMARY });
    serverTotal = 6;
    return savedTask("new");
  });
  assert.equal(summaryTotal(), 5);

  await settle();
  assert.equal(summaryTotal(), 6);
  assert.ok(shown.every((total) => total === 5 || total === 6), `went through ${shown.join(" ")}`);
});

test("a parent's Subtask count refetched during the save is never one too many", async () => {
  const subtask = { ...SECTION, parentTaskId: "parent" };

  // Whether or not the refetch has the new Subtask, its count is kept.
  for (const refetched of [2, 1]) {
    queryClient.setQueryData(LIST, [row("parent", { subtaskCount: 1 })]);
    await saveNewTask(queryClient, subtask, async () => {
      await refetchDuringSave(LIST, [row("parent", { subtaskCount: refetched })]);
      return savedTask("new", { parent_task_id: "parent" });
    });

    assert.deepEqual(subtaskCounts(), [refetched]);
  }
});

test("an old refetch of a Status tab that isn't on screen can't drop the new Task", async () => {
  const toDo = ["section-tasks", "p1", "s1", "to_do"];
  queryClient.setQueryData(toDo, []);
  let reply: (data: unknown) => void = () => {};

  await saveNewTask(queryClient, SECTION, async () => {
    void queryClient
      .fetchQuery({
        queryKey: toDo,
        queryFn: () => new Promise((resolve) => (reply = resolve)),
        staleTime: 0,
      })
      .catch(() => {});
    return savedTask("new");
  });
  reply([]);
  await settle();

  assert.deepEqual(ids(toDo), ["new"]);
});

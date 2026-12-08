import { test } from "node:test";
import assert from "node:assert/strict";
import { computeProjectHealth } from "../src/services/workflowMetricsService";
import type { StatusType, TaskDep } from "../src/types/database";

// Ticket 36: a Healthy Project's summary agrees with its Attention Items.

const PAST = "2020-01-01T00:00:00Z";

let nextId = 0;
function tasks(count: number, status: StatusType, due_date: string | null = null) {
  return Array.from({ length: count }, () => ({
    id: `task-${nextId++}`,
    status,
    section_id: null,
    due_date,
  }));
}

function health(rows: ReturnType<typeof tasks>, deps: TaskDep[] = []) {
  const { status, summary } = computeProjectHealth(rows, deps, 0, 1);
  return { status, summary };
}

const ON_TRACK = "Project is on track, but has work to review.";

test("a Healthy Project with an Idle, Overdue or dependent Task says there is work to review", () => {
  const upstream = tasks(1, "to_do");
  const downstream = tasks(1, "to_do");
  const dependency = {
    blocking_task_id: upstream[0].id,
    blocked_task_id: downstream[0].id,
  } as TaskDep;
  const others = () => [...tasks(5, "done"), ...tasks(4, "in_progress")];

  const cases = [
    health([...others(), ...tasks(1, "blocked")]),
    health([...others(), ...tasks(1, "waiting")]),
    health([...others(), ...tasks(1, "in_progress", PAST)]),
    health([...others(), ...upstream, ...downstream], [dependency]),
  ];

  for (const result of cases) {
    assert.deepEqual(result, { status: "healthy", summary: ON_TRACK });
  }
});

test("strong completion momentum also says there is work to review", () => {
  const result = health([...tasks(9, "done"), ...tasks(2, "in_progress"), ...tasks(1, "blocked")]);

  assert.deepEqual(result, {
    status: "healthy",
    summary: "Project is on track with strong completion momentum, but has work to review.",
  });
});

test("a Healthy Project with no Attention Items keeps its summary", () => {
  assert.deepEqual(health([...tasks(5, "done"), ...tasks(5, "in_progress")]), {
    status: "healthy",
    summary: "Project workflow is stable with no major blockers detected.",
  });
  assert.deepEqual(health(tasks(4, "done")), {
    status: "healthy",
    summary: "Project is progressing well with strong completion momentum.",
  });
});

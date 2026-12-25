import type { FetchQueryOptions, QueryClient, QueryKey } from "@tanstack/react-query";

import {
  projectOverviewCoreQuery,
  sectionSummaryQuery,
  sectionTasksQuery,
  taskDetailQuery,
} from "@/lib/page-queries";

/** How long to rest on an item before loading it, so sweeping past doesn't. */
const HOVER_DELAY_MS = 100;

export type PrefetchTarget =
  | { type: "project"; projectId: string }
  | { type: "section"; projectId: string; sectionId: string }
  | { type: "task"; taskId: string };

// Only one item is being pointed at, so one timer serves them all.
let pending: ReturnType<typeof setTimeout> | undefined;

function cancel() {
  clearTimeout(pending);
}

/** Runs one query ahead of the click. A failure leaves nothing to see. */
function fetchEarly<Data, Key extends QueryKey>(
  queryClient: QueryClient,
  query: FetchQueryOptions<Data, Error, Data, Key>
) {
  const cached = queryClient.getQueryCache().find({ queryKey: query.queryKey });
  // A screen watching the query has already loaded it. An early load there could
  // only surface an error on it.
  if (cached && cached.getObserversCount() > 0) return;
  const before = cached?.state;

  queryClient
    .fetchQuery({
      ...query,
      // An early load doesn't retry unless told to, and a click that arrives
      // while one is under way shares its outcome.
      retry: queryClient.getDefaultOptions().queries?.retry ?? 3,
    })
    .catch(() => {
      // Data loaded earlier would otherwise carry this error onto its screen.
      // If a screen has started watching since, it is waiting on this request,
      // so the error is its to report.
      if (before?.data !== undefined && cached?.getObserversCount() === 0) {
        cached.setState({ error: before.error, status: before.status });
      }
    });
}

/** Loads what opening `target` waits for, unless it is loaded and still fresh. */
function load(queryClient: QueryClient, target: PrefetchTarget) {
  switch (target.type) {
    case "project":
      // Not the Insights: the heaviest request, and it can write to the database.
      fetchEarly(queryClient, projectOverviewCoreQuery(target.projectId));
      break;
    case "section":
      fetchEarly(queryClient, sectionSummaryQuery(target.projectId, target.sectionId));
      fetchEarly(queryClient, sectionTasksQuery(target.projectId, target.sectionId));
      break;
    case "task":
      fetchEarly(queryClient, taskDetailQuery(target.taskId));
      break;
  }
}

/**
 * Event handlers for an item that opens `target`: resting the pointer on it, or
 * tabbing to it, starts loading what it opens.
 */
export function prefetchHandlers(queryClient: QueryClient, target: PrefetchTarget) {
  const start = (element: Pick<Element, "isConnected">) => {
    cancel();
    pending = setTimeout(() => {
      // Navigating or signing out removes an item without a leave or blur.
      if (element.isConnected) load(queryClient, target);
    }, HOVER_DELAY_MS);
  };

  return {
    // A finger has no hover; its "enter" is the tap itself.
    onPointerEnter: (event: {
      pointerType: string;
      currentTarget: Pick<Element, "isConnected">;
    }) => {
      if (event.pointerType !== "touch") start(event.currentTarget);
    },
    onPointerLeave: cancel,
    // Clicks focus too, as does a closing dialog; only the keyboard counts.
    onFocus: (event: {
      currentTarget: Pick<Element, "matches" | "isConnected">;
    }) => {
      if (event.currentTarget.matches(":focus-visible")) start(event.currentTarget);
    },
    onBlur: cancel,
  };
}

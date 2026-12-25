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

function prefetch<Data, Key extends QueryKey>(
  queryClient: QueryClient,
  query: FetchQueryOptions<Data, Error, Data, Key>
) {
  // Swallows failures: the load on click reports any error.
  void queryClient.prefetchQuery({
    ...query,
    // A prefetch doesn't retry unless told to, and a click that arrives while
    // one is under way shares its outcome.
    retry: queryClient.getDefaultOptions().queries?.retry ?? 3,
  });
}

/** Loads what opening `target` waits for, unless it is loaded and still fresh. */
function load(queryClient: QueryClient, target: PrefetchTarget) {
  switch (target.type) {
    case "project":
      // Not the Insights: the heaviest request, and it can write to the database.
      prefetch(queryClient, projectOverviewCoreQuery(target.projectId));
      break;
    case "section":
      prefetch(queryClient, sectionSummaryQuery(target.projectId, target.sectionId));
      prefetch(queryClient, sectionTasksQuery(target.projectId, target.sectionId));
      break;
    case "task":
      prefetch(queryClient, taskDetailQuery(target.taskId));
      break;
  }
}

/**
 * Event handlers for an item that opens `target`: resting the pointer on it, or
 * tabbing to it, starts loading what it opens.
 */
export function prefetchHandlers(queryClient: QueryClient, target: PrefetchTarget) {
  const start = () => {
    cancel();
    pending = setTimeout(() => load(queryClient, target), HOVER_DELAY_MS);
  };

  return {
    // A finger has no hover; its "enter" is the tap itself.
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType !== "touch") start();
    },
    onPointerLeave: cancel,
    // Clicks focus too, as does a closing dialog; only the keyboard counts.
    onFocus: (event: { currentTarget: Pick<Element, "matches"> }) => {
      if (event.currentTarget.matches(":focus-visible")) start();
    },
    onBlur: cancel,
  };
}

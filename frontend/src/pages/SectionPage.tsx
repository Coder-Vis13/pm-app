import { useState } from "react";
import {
  ArrowLeft,
  Plus,
} from "lucide-react";
import type { SortingState } from "@tanstack/react-table";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Progress,
  ProgressTrack,
  ProgressIndicator,
} from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";

import {
  getSectionTaskSummary,
  getSectionTasks,
} from "@/api/task";

import { invalidateAfterTaskChange } from "@/lib/invalidate-after-task-change";
import { queryKeys } from "@/lib/query-keys";

import type { StatusType } from "@/types/database";

import { TaskTable } from "./TaskTable";
import {
  ErrorState,
  StatusTab,
  StatusTabsList,
  SummarySkeleton,
} from "./section-task-ui";

import { CreateTaskDialog } from "../components/task/CreateTaskDialog";

const PAGE_CONTAINER =
  "mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10";

interface SectionPageProps {
  projectId: string;
  sectionId: string;
  sectionName?: string;
}

type TaskTab = "all" | StatusType;

const TABS: { value: TaskTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "to_do", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "waiting", label: "Waiting" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
];

export function SectionPage({
  projectId,
  sectionId,
  sectionName,
}: SectionPageProps) {
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState<TaskTab>("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskParentId, setCreateTaskParentId] = useState<string | null>(null);
  // Bumped on every open so CreateTaskDialog remounts with fresh form state.
  const [createTaskDialogKey, setCreateTaskDialogKey] = useState(0);
  const [taskToOpen, setTaskToOpen] = useState<string | null>(null);
  // Back or Forward can change Section under an open form, which would then
  // save into the other Section.
  const [lastSectionId, setLastSectionId] = useState(sectionId);
  if (sectionId !== lastSectionId) {
    setLastSectionId(sectionId);
    setCreateTaskOpen(false);
    setCreateTaskParentId(null);
  }

  const {
    data: summary = null,
    isPending: summaryPending,
    error: summaryQueryError,
  } = useQuery({
    queryKey: queryKeys.sectionSummary(projectId, sectionId),
    queryFn: () => getSectionTaskSummary(projectId, sectionId),
  });

  const {
    data: tasks = [],
    isPending: tasksPending,
    error: tasksQueryError,
  } = useQuery({
    queryKey: queryKeys.sectionTasks(projectId, sectionId, selectedTab),
    queryFn: () =>
      getSectionTasks(
        projectId,
        sectionId,
        selectedTab === "all" ? undefined : selectedTab
      ),
  });

  const summaryLoading = summaryPending;
  const loading = tasksPending;

  const summaryError =
    summaryQueryError instanceof Error
      ? summaryQueryError.message
      : summaryQueryError
        ? "Failed to load section summary."
        : null;

  const error =
    tasksQueryError instanceof Error
      ? tasksQueryError.message
      : tasksQueryError
        ? "Failed to load tasks."
        : null;

  const activeTabLabel =
    TABS.find((tab) => tab.value === selectedTab)?.label ?? "All";

  function openCreateTaskDialog(parentTaskId: string | null) {
    setCreateTaskParentId(parentTaskId);
    setCreateTaskDialogKey((key) => key + 1);
    setCreateTaskOpen(true);
  }

  return (
    <div className={PAGE_CONTAINER}>
      <div className="space-y-7">
        {/* Header */}
        <header className="space-y-4">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Project
          </button>

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {sectionName ?? "Section"}
              </h1>
            </div>

            <Button
              type="button"
              size="sm"
              className="shrink-0"
              onClick={() => openCreateTaskDialog(null)}
            >
              <Plus
                className="size-3.5"
                strokeWidth={1.75}
              />
              Create task
            </Button>
          </div>
        </header>

        {/* Progress */}
        <section className="space-y-2.5">
          {summaryLoading ? (
            <SummarySkeleton />
          ) : summaryError ? (
            <ErrorState message={summaryError} />
          ) : summary ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm tabular-nums">
                  <span className="font-medium text-foreground">
                    {summary.total}{" "}
                    {summary.total === 1 ? "task" : "tasks"}
                  </span>

                  <span className="text-muted-foreground">
                    {summary.completed} done
                  </span>

                  <span className="text-muted-foreground">
                    {summary.remaining} remaining
                  </span>
                </div>

                <span className="text-sm font-medium tabular-nums text-foreground">
                  {summary.progressPercent}%
                </span>
              </div>

              <Progress
                value={summary.progressPercent}
                className="gap-0"
              >
                <ProgressTrack className="h-1 bg-neutral-100">
                  <ProgressIndicator />
                </ProgressTrack>
              </Progress>
            </>
          ) : null}
        </section>

        {/* Task workspace */}
        <section className="space-y-3">
          <Tabs
            value={selectedTab}
            onValueChange={(value) =>
              setSelectedTab(value as TaskTab)
            }
          >
            <StatusTabsList>
              {TABS.map((tab) => (
                <StatusTab
                  key={tab.value}
                  value={tab.value}
                  label={tab.label}
                  count={
                    tab.value === "all"
                      ? summary?.total
                      : summary?.byStatus[tab.value]
                  }
                />
              ))}
            </StatusTabsList>
          </Tabs>

          {/* Keyed, so its task dialog and expanded rows stay with their Section. */}
          <TaskTable
            key={sectionId}
            tasks={tasks}
            loading={loading}
            error={error}
            emptyLabel={activeTabLabel}
            sorting={sorting}
            onSortingChange={setSorting}
            onTaskUpdated={() =>
              invalidateAfterTaskChange(queryClient, { projectId, sectionId })
            }
            onAddSubtask={openCreateTaskDialog}
            taskToOpen={taskToOpen}
            onTaskOpened={() => setTaskToOpen(null)}
            showProjectContext={false}
          />
          <CreateTaskDialog
            key={createTaskDialogKey}
            open={createTaskOpen}
            onClose={() => {
              setCreateTaskOpen(false);
              setCreateTaskParentId(null);
            }}
            projectId={projectId}
            sectionId={sectionId}
            sectionName={sectionName}
            initialParentTaskId={createTaskParentId}
          />
        </section>
      </div>
    </div>
  );
}

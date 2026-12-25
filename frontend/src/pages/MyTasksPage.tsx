import { useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getMyTasks } from "@/api/task";
import { queryKeys } from "@/lib/query-keys";
import type { StatusType } from "@/types/database";

import { TaskTable } from "./TaskTable";
import { Tabs } from "@/components/ui/tabs";
import { ErrorState, StatusTab, StatusTabsList } from "./section-task-ui";

const TABS: {
  value: "all" | StatusType;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "to_do", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "waiting", label: "Waiting" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
];

export function MyTasksPage() {
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState<"all" | StatusType>("all");
  const [sorting, setSorting] = useState<SortingState>([]);

  const {
    data: tasks = [],
    isPending,
    error,
  } = useQuery({
    queryKey: queryKeys.myTasks(),
    queryFn: getMyTasks,
  });

  const loading = isPending;

  const errorMessage =
    error instanceof Error
      ? error.message
      : error
        ? "Failed to load your tasks."
        : null;

  const filteredTasks = useMemo(() => {
    if (selectedTab === "all") {
      return tasks;
    }

    return tasks.filter((task) => task.status === selectedTab);
  }, [tasks, selectedTab]);

  const activeTabLabel =
    TABS.find((tab) => tab.value === selectedTab)?.label ?? "All";

  function refreshTasks() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.myTasks() });
  }

  if (errorMessage && !loading) {
    return (
      <div className="p-4 sm:p-8">
        <ErrorState message={errorMessage} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            My tasks
          </h1>

          <p className="text-sm text-muted-foreground">
            Tasks assigned to you across your projects.
          </p>
        </header>

        <section className="space-y-3">
          <Tabs
            value={selectedTab}
            onValueChange={(value) =>
              setSelectedTab(value as "all" | StatusType)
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
                      ? tasks.length
                      : tasks.filter((task) => task.status === tab.value)
                          .length
                  }
                />
              ))}
            </StatusTabsList>
          </Tabs>

          <TaskTable
            tasks={filteredTasks}
            loading={loading}
            error={errorMessage}
            emptyLabel={
              selectedTab === "all"
                ? "My tasks"
                : activeTabLabel
            }
            sorting={sorting}
            onSortingChange={setSorting}
            onTaskUpdated={refreshTasks}
            showProjectContext
          />
        </section>
      </div>
    </div>
  );
}

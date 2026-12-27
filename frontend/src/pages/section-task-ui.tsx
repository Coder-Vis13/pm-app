import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Loader2,
  ListTree,
  Plus,
} from "lucide-react";

import { PriorityBadge, StatusBadge } from "@/components/task/ToneBadges";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PriorityLevel, StatusType, TaskAssignee } from "@/types/database";

import { formatDueDate, getInitials } from "@/lib/task-format";

/**
 * The status tab strip on the Section page and My Tasks (ticket 21). Goes
 * inside a `Tabs`; the active tab has a brand-600 underline and a brand-700
 * label.
 */
export function StatusTabsList({ children }: { children: ReactNode }) {
  return (
    <TabsList
      variant="line"
      className="h-auto w-full justify-start gap-0 overflow-x-auto border-b border-neutral-200 pb-0"
    >
      {children}
    </TabsList>
  );
}

export function StatusTab({
  value,
  label,
  count,
}: {
  value: string;
  label: string;
  count?: number;
}) {
  return (
    <TabsTrigger
      value={value}
      className="shrink-0 gap-1.5 rounded-none px-3 pb-2.5 pt-1.5 text-sm font-medium text-muted-foreground after:bg-brand-600 data-active:text-brand-700 data-active:hover:text-brand-700"
    >
      {label}

      {count !== undefined && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {count}
        </span>
      )}
    </TabsTrigger>
  );
}

export function SubtaskIndicator({
  count,
  expanded,
  onClick,
}: {
  count: number;
  expanded: boolean;
  onClick: () => void;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground transition-colors hover:bg-neutral-100 hover:text-foreground"
      aria-label={
        expanded
          ? "Collapse subtasks"
          : "Expand subtasks"
      }
    >
      {expanded ? (
        <ChevronDown
          className="size-3"
          strokeWidth={1.75}
        />
      ) : (
        <ChevronRight
          className="size-3"
          strokeWidth={1.75}
        />
      )}

      <ListTree
        className="size-3.5"
        strokeWidth={1.75}
      />

      {count}
    </button>
  );
}

export function AssigneeCell({
  assignees,
}: {
  assignees: TaskAssignee[];
}) {
  if (assignees.length === 0) {
    return (
      <span className="text-sm text-muted-foreground">
        Unassigned
      </span>
    );
  }

  const first = assignees[0];
  const name =
    first.app_user?.name ?? "Unknown user";
  const extraCount = assignees.length - 1;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar size="sm">
        <AvatarFallback userId={first.user_id} className="font-medium">
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0">
        <p className="truncate text-sm text-foreground">
          {name}
        </p>

        {extraCount > 0 && (
          <p className="text-xs text-muted-foreground">
            +{extraCount} more
          </p>
        )}
      </div>
    </div>
  );
}

// The task table's badge shape: squarer than the default pill, with a dot.
const TABLE_BADGE_CLASS = "h-6 rounded-md px-2 text-xs font-normal";

export function TablePriorityBadge({ priority }: { priority: PriorityLevel }) {
  return <PriorityBadge priority={priority} dot className={TABLE_BADGE_CLASS} />;
}

export function TableStatusBadge({ status }: { status: StatusType }) {
  return <StatusBadge status={status} dot className={TABLE_BADGE_CLASS} />;
}

export function DueDateCell({
  dueDate,
  status,
}: {
  dueDate: string | null;
  status: StatusType;
}) {
  if (!dueDate) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

  const { label, isOverdue: isPastDue } = formatDueDate(dueDate);
  // Overdue = not Done and Due Date has passed (GLOSSARY.md).
  const isOverdue = isPastDue && status !== "done";

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm ${
        isOverdue ? "text-red-600" : "text-foreground"
      }`}
    >
      <Calendar className="size-3.5 shrink-0 opacity-60" strokeWidth={1.75} />
      {label}
    </span>
  );
}

export function DependencyCell({ count }: { count: number }) {
  if (count === 0) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <GitBranch className="size-3.5 shrink-0" strokeWidth={1.75} />
      {count}
    </span>
  );
}

export function SummarySkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex gap-6">
        <div className="h-4 w-16 animate-pulse rounded bg-muted" />
        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-1.5 w-full animate-pulse rounded-full bg-muted" />
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-4 py-3">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="ml-auto h-4 w-16 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function LoadingState({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
      {message}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 px-4 py-6 text-sm text-red-600">
      <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>{message}</span>
    </div>
  );
}

export function EmptyTasksState({ tabLabel }: { tabLabel: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <p className="text-sm text-muted-foreground">
        No {tabLabel === "All" ? "" : `${tabLabel.toLowerCase()} `}
        tasks in this section.
      </p>
      <Button type="button" variant="outline" size="sm">
        <Plus className="size-3.5" strokeWidth={1.75} />
        Create task
      </Button>
    </div>
  );
}

export function SortIcon({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") {
    return <ArrowUp className="size-3.5 text-foreground" strokeWidth={2} />;
  }

  if (direction === "desc") {
    return <ArrowDown className="size-3.5 text-foreground" strokeWidth={2} />;
  }

  // Shown before any click, so it's clear the column can be sorted.
  return <ArrowUpDown className="size-3.5 opacity-60" strokeWidth={1.75} />;
}

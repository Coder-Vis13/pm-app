import type { PriorityLevel, StatusType } from "@/types/database";

export const PAGE_CONTAINER =
  "mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10";

export const STATUS_LABELS: Record<StatusType, string> = {
  to_do: "To do",
  in_progress: "In progress",
  waiting: "Waiting",
  blocked: "Blocked",
  done: "Done",
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return name.slice(0, 2).toUpperCase();
}

export function priorityBadgeVariant(priority: PriorityLevel) {
  if (priority === "critical") return "danger" as const;
  if (priority === "high") return "warning" as const;
  if (priority === "medium") return "outline" as const;
  return "secondary" as const;
}

export function statusBadgeVariant(status: StatusType) {
  if (status === "done") return "success" as const;
  if (status === "blocked") return "danger" as const;
  if (status === "in_progress") return "default" as const;
  if (status === "waiting") return "warning" as const;
  return "outline" as const;
}

export function formatDueDate(dueDate: string) {
  const date = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(date);
  due.setHours(0, 0, 0, 0);

  const isOverdue = due < today;

  return {
    label: date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    isOverdue,
  };
}

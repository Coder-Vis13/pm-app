import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  Calendar,
  ChevronLeft,
  Flag,
  ListTree,
  Loader2,
  User,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";

import {
  addTaskAssignee,
  createTask,
  createSubtask,
} from "@/api/task";
import { getProjectMembers } from "@/api/user";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { oneAtATime } from "@/lib/one-at-a-time";
import { saveNewTask } from "@/lib/save-new-task";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/task-format";

import type {
  AppUser,
  PriorityLevel,
  ProjectMember,
  StatusType,
} from "@/types/database";


interface CreateTaskDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  sectionId: string;
  sectionName?: string;
  // Read only on mount. Callers pass a new `key` each time the dialog opens
  // so it starts fresh.
  initialParentTaskId?: string | null;
}

const PRIORITIES: PriorityLevel[] = [
  "low",
  "medium",
  "high",
  "critical",
];

const STATUSES: StatusType[] = [
  "to_do",
  "in_progress",
  "waiting",
  "blocked",
  "done",
];

interface ProjectMemberWithUser extends ProjectMember {
  app_user?: AppUser | null;
}

export function CreateTaskDialog({
  open,
  onClose,
  projectId,
  sectionId,
  sectionName,
  initialParentTaskId,
}: CreateTaskDialogProps) {
  const queryClient = useQueryClient();
  // Ignores a second press of either create button while the first is saving.
  const [submitOnce] = useState(oneAtATime);

  const [taskType, setTaskType] = useState<"task" | "subtask">(
    initialParentTaskId ? "subtask" : "task"
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [status, setStatus] =
    useState<StatusType>("to_do");

  const [priority, setPriority] =
    useState<PriorityLevel>("medium");

  const [assigneeId, setAssigneeId] =
    useState("unassigned");

  const [parentTaskId, setParentTaskId] =
    useState(initialParentTaskId ?? "none");

  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [members, setMembers] = useState<
    ProjectMemberWithUser[]
  >([]);

  const [loadingMembers, setLoadingMembers] =
    useState(false);

  // Which create button is saving: the one that closes the dialog afterwards,
  // or the one that goes on to the Subtask step.
  const [saving, setSaving] = useState<
    "then-close" | "then-subtask" | null
  >(null);
  const creating = saving !== null;

  const [error, setError] = useState<string | null>(
    null
  );

  const [parentTaskTitle, setParentTaskTitle] = useState("");


useEffect(() => {
  if (!open) {
    return;
  }

  let cancelled = false;

  async function loadMembers() {
    try {
      setLoadingMembers(true);

      const data = await getProjectMembers(projectId);

      if (!cancelled) {
        setMembers(data);
      }
    } catch (err) {
      if (!cancelled) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load project members."
        );
      }
    } finally {
      if (!cancelled) {
        setLoadingMembers(false);
      }
    }
  }

  loadMembers();

  return () => {
    cancelled = true;
  };
}, [open, projectId]);


/** What a Task and a Subtask are both created with. */
function sharedFields(trimmedTitle: string) {
  return {
    title: trimmedTitle,
    description: description.trim() || undefined,
    priority,
    startDate: startDate ? new Date(startDate).toISOString() : undefined,
    dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
  };
}

/** Creates the Task with its Assignee, then closes or goes on to the Subtask step. */
async function handleCreateTask(next: "then-close" | "then-subtask") {
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    setError("Task title is required.");
    return;
  }

  try {
    setSaving(next);
    setError(null);

    let assigneeError: string | null = null;

    const task = await saveNewTask(
      queryClient,
      { projectId, sectionId },
      async () => {
        const task = await createTask(projectId, {
          ...sharedFields(trimmedTitle),
          sectionId,
          status,
        });

        if (assigneeId === "unassigned") {
          return task;
        }

        // The Task is saved by now, so a failure here must not send the user
        // back to create it again.
        try {
          const { assignee, updatedAt } = await addTaskAssignee(
            task.id,
            assigneeId,
            task.updated_at
          );

          return {
            ...task,
            updated_at: updatedAt,
            assignees: [{ ...assignee, app_user: selectedMember?.app_user }],
          };
        } catch (err) {
          assigneeError = `"${task.title}" was created, but its assignee couldn't be added${
            err instanceof Error ? `: ${err.message}` : "."
          }`;
          return task;
        }
      }
    );

    // Still `saving`, so the buttons stay disabled while the dialog animates
    // closed. If the Assignee failed, stay open to say so, on the Subtask step
    // so the Task can't be created again.
    if (next === "then-close" && !assigneeError) {
      onClose();
      return;
    }

setTaskType("subtask");
setParentTaskId(task.id);
setParentTaskTitle(task.title);

setTitle("");
setDescription("");
setStatus("to_do");
setPriority(task.priority);
setError(assigneeError);
setSaving(null);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to create task."
    );
    setSaving(null);
  }
}


  async function handleCreateSubtask() {
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setError("Task title is required.");
      return;
    }

    if (parentTaskId === "none") {
      setError("A parent task is required.");
      return;
    }

    try {
      setSaving("then-close");
      setError(null);

      await saveNewTask(
        queryClient,
        { projectId, sectionId, parentTaskId },
        () => createSubtask(parentTaskId, sharedFields(trimmedTitle))
      );

      // Still `saving`, so the buttons stay disabled while the dialog animates
      // closed. It is mounted afresh the next time it opens.
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create task."
      );
      setSaving(null);
    }
  }

  const selectedMember = members.find(
    (member) =>
      (member.user_id ?? member.id) === assigneeId
  );

  

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value && !creating) {
          onClose();
        }
      }}
    >
      <DialogContent className="w-[calc(100%-2rem)] max-w-3xl gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
        {/* Header */}
        <DialogHeader className="border-b border-neutral-100 px-5 py-5 sm:px-7">
          <DialogTitle className="text-base font-semibold">
            New {taskType}
          </DialogTitle>

          <DialogDescription className="text-xs">
            {sectionName
              ? `Create a ${taskType} in ${sectionName}.`
              : `Create a new ${taskType}.`}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-6 sm:px-7">
          <div className="space-y-6">
            
            {/* Title */}
            <Input
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder={
                taskType === "subtask"
                  ? "Subtask title"
                  : "Task title"
              }
              autoFocus
              className="h-auto border-0 px-0 text-2xl font-semibold shadow-none focus-visible:ring-0 placeholder:text-neutral-300"
            />

            {/* Description */}
            <Textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Add a description..."
              rows={5}
              className="resize-none rounded-lg border-neutral-200 bg-neutral-50/50 text-sm leading-6 focus-visible:bg-background"
            />

            {/* Fields */}
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {/* The server starts a Subtask as To do, with its parent's first Assignee. */}
              {taskType === "task" && (
                <CreateField
                  icon={<Flag className="size-4" />}
                  label="Status"
                >
                  <Select
                    value={status}
                    items={STATUS_LABELS}
                    onValueChange={(value) =>
                      setStatus(
                        value as StatusType
                      )
                    }
                  >
                    <SelectTrigger className="h-9 border-neutral-200">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      {STATUSES.map((value) => (
                        <SelectItem
                          key={value}
                          value={value}
                        >
                          {STATUS_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CreateField>
              )}

              <CreateField
                icon={<Flag className="size-4" />}
                label="Priority"
              >
                <Select
                  value={priority}
                  items={PRIORITY_LABELS}
                  onValueChange={(value) =>
                    setPriority(
                      value as PriorityLevel
                    )
                  }
                >
                  <SelectTrigger className="h-9 border-neutral-200">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    {PRIORITIES.map((value) => (
                      <SelectItem
                        key={value}
                        value={value}
                      >
                        {PRIORITY_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CreateField>

              {taskType === "task" && (
                <CreateField
                  icon={<User className="size-4" />}
                  label="Assignee"
                >
                  <Select
                    value={assigneeId}
                    onValueChange={(value) =>
                      setAssigneeId(
                        value ?? "unassigned"
                      )
                    }
                    disabled={loadingMembers}
                  >
                    <SelectTrigger className="h-9 border-neutral-200">
                      <SelectValue>
                        {assigneeId === "unassigned"
                          ? "Unassigned"
                          : selectedMember?.app_user
                              ?.name ??
                            "Unknown user"}
                      </SelectValue>
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="unassigned">
                        Unassigned
                      </SelectItem>

                      {members.map((member) => {
                        const value =
                          member.user_id ??
                          member.id;

                        return (
                          <SelectItem
                            key={value}
                            value={value}
                          >
                            {member.app_user?.name ??
                              "Unknown user"}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </CreateField>
              )}

{taskType === "subtask" && (
  <CreateField
    icon={<ListTree className="size-4" />}
    label="Parent task"
  >
    <div className="flex h-9 items-center rounded-md border border-neutral-200 bg-neutral-50 px-3 text-sm">
      {parentTaskTitle || "Selected parent task"}
    </div>
  </CreateField>
)}

              <CreateField
                icon={
                  <Calendar className="size-4" />
                }
                label="Start date"
              >
                <Input
                  type="date"
                  value={startDate}
                  onChange={(event) =>
                    setStartDate(event.target.value)
                  }
                  className="h-9 border-neutral-200"
                />
              </CreateField>

              <CreateField
                icon={
                  <Calendar className="size-4" />
                }
                label="Due date"
              >
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(event) =>
                    setDueDate(event.target.value)
                  }
                  className="h-9 border-neutral-200"
                />
              </CreateField>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-600">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
<div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 bg-neutral-50/40 px-5 py-3.5 sm:px-7">
  {taskType === "task" ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={creating || !title.trim()}
      onClick={() => submitOnce(() => handleCreateTask("then-subtask"))}
    >
      {saving === "then-subtask" ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <ListTree className="size-3.5" />
      )}
      Create subtask
    </Button>
  ) : (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={creating}
      onClick={() => {
        setTaskType("task");
        setParentTaskId("none");
        setParentTaskTitle("");
      }}
    >
      <ChevronLeft className="size-3.5" />
      Back to parent task
    </Button>
  )}

  <div className="ml-auto flex items-center gap-2">
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={creating}
      onClick={onClose}
    >
      Cancel
    </Button>

    <Button
      type="button"
      size="sm"
      disabled={creating || !title.trim()}
      onClick={() =>
        submitOnce(
          taskType === "subtask"
            ? handleCreateSubtask
            : () => handleCreateTask("then-close")
        )
      }
    >
      {saving === "then-close" && (
        <Loader2 className="size-3.5 animate-spin" />
      )}

      {taskType === "subtask"
        ? "Create subtask"
        : "Create task"}
    </Button>
  </div>
</div>
      </DialogContent>
    </Dialog>
  );
}

function CreateField({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>

      {children}
    </div>
  );
}
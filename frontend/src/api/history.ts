import { get } from "../lib/api-client";
import type {
  AssigneeEvent,
  StatusSegment,
  TaskHistory,
} from "../types/database";

const getTaskHistory = (
  taskId: string
): Promise<TaskHistory[]> =>
  get(`/api/history/tasks/${taskId}`);

const getTaskStatusSegments = (
  taskId: string
): Promise<StatusSegment[]> =>
  get(`/api/history/tasks/${taskId}/segments`);

const getProjectHistory = (
  projectId: string
): Promise<TaskHistory[]> =>
  get(`/api/history/projects/${projectId}`);

const verifyAuditChain = () =>
  get("/api/history/audit");

const getAuditEntries = () =>
  get("/api/history/audit/entries");

const getTaskAssigneeEvents = (
  taskId: string
): Promise<AssigneeEvent[]> =>
  get(`/api/history/tasks/${taskId}/assignee-events`);

  
export {
  getTaskHistory,
  getTaskStatusSegments,
  getProjectHistory,
  verifyAuditChain,
  getAuditEntries,
  getTaskAssigneeEvents
};
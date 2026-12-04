import { get } from "@/lib/api-client";
import type {
  ProjectMemberWithUser,
} from "@/types/database";



const getProjectMembers = (
  projectId: string
): Promise<ProjectMemberWithUser[]> =>
  get(`/api/projects/${projectId}/members`);

export {
  getProjectMembers,
};
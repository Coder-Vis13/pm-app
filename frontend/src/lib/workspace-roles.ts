import type { RoleType } from "../types/database";

/** Whether a caller with this Workspace Role may create Projects: Editors and Admins (incl. the Owner). */
export function canCreateProjects(role: RoleType | null | undefined): boolean {
  return role === "editor" || role === "admin";
}

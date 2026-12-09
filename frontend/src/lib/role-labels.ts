import type { RoleType } from "../types/database";

/** Every Role, highest first. */
export const ROLES: readonly RoleType[] = ["admin", "editor", "viewer"];

/** Each Role as the glossary names it, for Workspace and Project Roles alike. */
export const ROLE_LABELS: Record<RoleType, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

/** Whether `value` is a Role (Admin, Editor or Viewer). */
export function isRole(value: unknown): value is RoleType {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

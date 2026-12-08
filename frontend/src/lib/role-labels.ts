import type { RoleType } from "../types/database";

/** Each Role as the glossary names it, for Workspace and Project Roles alike. */
export const ROLE_LABELS: Record<RoleType, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

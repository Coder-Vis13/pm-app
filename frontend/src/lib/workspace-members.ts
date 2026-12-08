import type { RoleType, WorkspaceMemberWithUser } from "../types/database";

/** One row of the Workspace settings → Members table. */
export interface WorkspaceMemberRow {
  key: string;
  name: string;
  /** Null for a Member with no email, such as a Demo Visitor. */
  email: string | null;
  /** The Workspace Role. */
  role: RoleType;
  isOwner: boolean;
  /** Whether this row is the signed-in user. */
  isCurrentUser: boolean;
}

/** The Members table's rows: the Workspace Owner first, then everyone else by name. */
export function workspaceMemberRows(
  members: readonly WorkspaceMemberWithUser[],
  currentUserId: string | null
): WorkspaceMemberRow[] {
  return members
    .map((member) => ({
      key: member.id,
      name: member.app_user?.name ?? "Unknown user",
      email: member.app_user?.email ?? null,
      role: member.role,
      isOwner: member.is_owner,
      isCurrentUser: currentUserId !== null && member.user_id === currentUserId,
    }))
    .sort(
      (a, b) =>
        Number(b.isOwner) - Number(a.isOwner) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
}

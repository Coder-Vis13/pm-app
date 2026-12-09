import type { RoleType, WorkspaceMemberWithUser } from "../types/database";

/** One row of the Workspace settings → Members table. */
export interface WorkspaceMemberRow {
  key: string;
  /** The Member's user ID, which the Role-change endpoint takes. */
  userId: string | null;
  name: string;
  /** Null for a Member with no email, such as a Demo Visitor. */
  email: string | null;
  /** The Workspace Role. */
  role: RoleType;
  isOwner: boolean;
  /** Whether this row is the signed-in user. */
  isCurrentUser: boolean;
  /** Whether the signed-in user may change this Workspace Role: Workspace Admins may, except the Workspace Owner's. */
  canChangeRole: boolean;
}

/** The Members table's rows: the Workspace Owner first, then everyone else by name. */
export function workspaceMemberRows(
  members: readonly WorkspaceMemberWithUser[],
  currentUserId: string | null
): WorkspaceMemberRow[] {
  const isCurrentUser = (member: WorkspaceMemberWithUser) =>
    currentUserId !== null && member.user_id === currentUserId;
  const currentUserIsAdmin = members.some(
    (member) => isCurrentUser(member) && member.role === "admin"
  );

  return members
    .map((member) => ({
      key: member.id,
      userId: member.user_id,
      name: member.app_user?.name ?? "Unknown user",
      email: member.app_user?.email ?? null,
      role: member.role,
      isOwner: member.is_owner,
      isCurrentUser: isCurrentUser(member),
      canChangeRole: currentUserIsAdmin && !member.is_owner && member.user_id !== null,
    }))
    .sort(
      (a, b) =>
        Number(b.isOwner) - Number(a.isOwner) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
}

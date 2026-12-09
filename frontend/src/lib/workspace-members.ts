import type { RoleType, WorkspaceMemberWithUser } from "../types/database";

/**
 * One row of the Workspace settings → Members table. `canChangeRole` says
 * whether the signed-in user may change this Workspace Role: Workspace Admins
 * may, except the Workspace Owner's. A row whose Role can be changed always
 * has the user ID the Role-change endpoint takes. `canRemove`: a Workspace Admin
 * may remove everyone but the Workspace Owner and themselves. `canLeave`: the
 * signed-in user's own row, unless they are the Workspace Owner. Both need the
 * user ID the Remove endpoint takes.
 */
export type WorkspaceMemberRow = WorkspaceMemberRowDetails &
  (
    | { canChangeRole: true; userId: string }
    | { canChangeRole: false; userId: string | null }
  ) &
  (
    | { canRemove: true; userId: string }
    | { canRemove: false }
  ) &
  (
    | { canLeave: true; userId: string }
    | { canLeave: false }
  );

interface WorkspaceMemberRowDetails {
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
  const isCurrentUser = (member: WorkspaceMemberWithUser) =>
    currentUserId !== null && member.user_id === currentUserId;
  const currentUserIsAdmin = members.some(
    (member) => isCurrentUser(member) && member.role === "admin"
  );

  return members
    .map((member): WorkspaceMemberRow => {
      const details: WorkspaceMemberRowDetails = {
        key: member.id,
        name: member.app_user?.name ?? "Unknown user",
        email: member.app_user?.email ?? null,
        role: member.role,
        isOwner: member.is_owner,
        isCurrentUser: isCurrentUser(member),
      };
      const userId = member.user_id;
      const adminCanManage = currentUserIsAdmin && !member.is_owner && userId !== null;
      const canLeave = details.isCurrentUser && !member.is_owner && userId !== null;
      const canRemove = adminCanManage && !details.isCurrentUser;
      return {
        ...details,
        userId,
        canChangeRole: adminCanManage,
        canRemove,
        canLeave,
      } as WorkspaceMemberRow;
    })
    .sort(
      (a, b) =>
        Number(b.isOwner) - Number(a.isOwner) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
}

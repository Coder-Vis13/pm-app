import { get, post, patch, del } from "../lib/api-client";
import type {
  InviteMembersResponse,
  RoleType,
  WorkspaceInvitation,
  Workspace,
  WorkspaceMember,
  WorkspaceMemberWithUser,
  WorkspaceWithRole,
} from "../types/database";

const getWorkspaces = (): Promise<WorkspaceWithRole[]> =>
  get("/api/workspaces");

const createWorkspace = (name: string): Promise<Workspace> =>
  post("/api/workspaces", { name });

const getWorkspace = (workspaceId: string): Promise<Workspace> =>
  get(`/api/workspaces/${workspaceId}`);

const updateWorkspace = (
  workspaceId: string,
  name: string
): Promise<Workspace> =>
  patch(`/api/workspaces/${workspaceId}`, { name });

const deleteWorkspace = (workspaceId: string) =>
  del(`/api/workspaces/${workspaceId}`);

const getWorkspaceMembers = (
  workspaceId: string
): Promise<WorkspaceMemberWithUser[]> =>
  get(`/api/workspaces/${workspaceId}/members`);

/** Workspace Admin only; the Workspace Owner's Role can't be changed. */
const changeWorkspaceMemberRole = (
  workspaceId: string,
  memberUserId: string,
  role: RoleType
): Promise<Omit<WorkspaceMember, "created_at">> =>
  patch(`/api/workspaces/${workspaceId}/members/${memberUserId}`, { role });

/** Workspace Admin removes a Member; any Member but the Owner may remove themselves (leave). */
const removeWorkspaceMember = (workspaceId: string, memberUserId: string) =>
  del(`/api/workspaces/${workspaceId}/members/${memberUserId}`);

/** Workspace Admin only: one Invitation per address, with a result for each. */
const inviteMembers = (
  workspaceId: string,
  emails: string[],
  role: RoleType
): Promise<InviteMembersResponse> =>
  post(`/api/workspaces/${workspaceId}/invitations`, { emails, role });

/** Workspace Admin only: pending, expired and not-delivered Invitations. */
const getInvitations = (workspaceId: string): Promise<WorkspaceInvitation[]> =>
  get(`/api/workspaces/${workspaceId}/invitations`);

/** Workspace Admin only: the Invitation's current link, the same one that was emailed. */
const copyInvitationLink = (invitationId: string): Promise<{ url: string }> =>
  post(`/api/invitations/${invitationId}/link`, {});

/** Workspace Admin only: new link, 7 more days, re-emailed. One per minute per Invitation. */
const resendInvitation = (invitationId: string): Promise<void> =>
  post(`/api/invitations/${invitationId}/resend`, {});

/** Workspace Admin only: the Invitation can no longer be used. */
const cancelInvitation = (invitationId: string) => del(`/api/invitations/${invitationId}`);

export {
  getInvitations,
  copyInvitationLink,
  cancelInvitation,
  resendInvitation,
  inviteMembers,
  changeWorkspaceMemberRole,
  removeWorkspaceMember,
  getWorkspaces,
  createWorkspace,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  getWorkspaceMembers,
};
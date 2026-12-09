import { get, post } from "../lib/api-client";
import type { InvitePreview } from "../lib/invite-page";

/** Needs no sign-in: whoever holds the link sees its Workspace, inviter, Role and masked email. */
export const getInvitePreview = (token: string): Promise<InvitePreview> =>
  get(`/api/invitations/by-token/${encodeURIComponent(token)}`);

/** The signed-in invitee joins the Workspace with the Invitation's Role. */
export const acceptInvitation = (token: string): Promise<{ workspaceId: string }> =>
  post(`/api/invitations/by-token/${encodeURIComponent(token)}/accept`, {});

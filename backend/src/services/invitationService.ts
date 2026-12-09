import { createHash, randomBytes } from "crypto";
import { supabase } from "../lib/supabaseClient";
import { AppError, assertFound } from "../lib/errors";
import type { Mailer } from "../lib/mailer";
import { assertRoleType, requireWorkspaceRole } from "./accessService";
import type { RoleType } from "../types/database";

export const MAX_EMAILS_PER_REQUEST = 20;
export const MAX_SENDS_PER_WORKSPACE_PER_DAY = 50;
const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type InviteResult =
  | "invited"
  | "already_member"
  | "already_invited"
  | "invalid_email"
  | "not_delivered";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

function isValidEmail(email: string) {
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

/** A fresh token (32 random bytes) and the sha256 hash that is stored in its place. */
function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}

function inviteUrl(token: string) {
  const base = (process.env.FRONTEND_URL ?? "http://localhost:5173").replace(/\/$/, "");
  return `${base}/invite/${token}`;
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new AppError(error.message, 500);
}

interface OpenInvitation {
  id: string;
  email: string;
  expires_at: string;
  send_count: number;
}

/**
 * A Workspace Admin invites each of `rawEmails` to the Workspace with `rawRole`
 * (default Editor). Returns one result per distinct address. The invite email
 * is sent after the database write; a failed send keeps the Invitation.
 */
export async function inviteMembers(params: {
  workspaceId: string;
  actorId: string;
  actorIsAnonymous: boolean;
  rawEmails: unknown;
  rawRole: unknown;
  mailer: Mailer;
  now?: Date;
}): Promise<{ results: { email: string; result: InviteResult }[] }> {
  const { workspaceId, actorId, mailer } = params;
  const now = params.now ?? new Date();

  if (params.actorIsAnonymous) {
    throw new AppError("Create an account to invite teammates", 403);
  }
  await requireWorkspaceRole(actorId, workspaceId, "admin");

  const role = params.rawRole === undefined ? "editor" : assertRoleType(params.rawRole);
  const { rawEmails } = params;
  if (!Array.isArray(rawEmails) || rawEmails.length === 0 || !rawEmails.every((e) => typeof e === "string")) {
    throw new AppError("emails must be a non-empty list of email addresses", 400);
  }
  if (rawEmails.length > MAX_EMAILS_PER_REQUEST) {
    throw new AppError(`Invite at most ${MAX_EMAILS_PER_REQUEST} emails at a time`, 400);
  }

  const emails = [...new Set(rawEmails.map((email: string) => email.trim().toLowerCase()))];
  const valid = emails.filter(isValidEmail);

  await requireSendBudget(workspaceId, valid.length, now);

  const [{ data: workspace, error: workspaceError }, { data: inviter, error: inviterError }] =
    await Promise.all([
      supabase.from("workspace").select("name, owner_user_id").eq("id", workspaceId).maybeSingle(),
      supabase.from("app_user").select("name").eq("id", actorId).maybeSingle(),
    ]);
  throwIfError(workspaceError);
  throwIfError(inviterError);
  const workspaceRow = assertFound(workspace, "Workspace");

  const memberEmails = await existingMemberEmails(workspaceId, workspaceRow.owner_user_id, valid);
  const openByEmail = await openInvitations(workspaceId, valid);

  const results: { email: string; result: InviteResult }[] = [];
  for (const email of emails) {
    if (!isValidEmail(email)) {
      results.push({ email, result: "invalid_email" });
      continue;
    }
    if (memberEmails.has(email)) {
      results.push({ email, result: "already_member" });
      continue;
    }

    const { token, hash } = newToken();
    const expiresAt = new Date(now.getTime() + INVITATION_LIFETIME_MS).toISOString();
    const open = openByEmail.get(email);
    let invitation: { id: string; send_count: number };

    if (open) {
      if (new Date(open.expires_at) > now) {
        results.push({ email, result: "already_invited" });
        continue;
      }
      // Expired: the same Invitation gets a new token and a new week.
      const { error } = await supabase
        .from("workspace_invitation")
        .update({
          token_hash: hash,
          expires_at: expiresAt,
          role,
          invited_by: actorId,
          last_sent_at: null,
        })
        .eq("id", open.id);
      throwIfError(error);
      invitation = open;
    } else {
      const { data, error } = await supabase
        .from("workspace_invitation")
        .insert({
          workspace_id: workspaceId,
          email,
          role,
          token_hash: hash,
          invited_by: actorId,
          expires_at: expiresAt,
        })
        .select("id, send_count")
        .single();
      if (error?.code === "23505") {
        // A concurrent request created the open Invitation first.
        results.push({ email, result: "already_invited" });
        continue;
      }
      throwIfError(error);
      invitation = data!;
    }

    const delivered = await sendInvitationEmail(mailer, {
      to: email,
      token,
      role,
      inviterName: inviter?.name ?? "A teammate",
      workspaceName: workspaceRow.name,
    });
    if (delivered) {
      const { error } = await supabase
        .from("workspace_invitation")
        .update({ last_sent_at: now.toISOString(), send_count: invitation.send_count + 1 })
        .eq("id", invitation.id);
      throwIfError(error);
    }
    // An expired Invitation that was re-sent is still reported as already invited.
    const sent: InviteResult = open ? "already_invited" : "invited";
    results.push({ email, result: delivered ? sent : "not_delivered" });
  }

  return { results };
}

/** 429 when sending to `count` more addresses would pass the Workspace's daily cap. */
async function requireSendBudget(workspaceId: string, count: number, now: Date) {
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const { count: sentToday, error } = await supabase
    .from("workspace_invitation")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .gte("last_sent_at", since);
  throwIfError(error);
  if ((sentToday ?? 0) + count > MAX_SENDS_PER_WORKSPACE_PER_DAY) {
    throw new AppError(
      `This Workspace can send at most ${MAX_SENDS_PER_WORKSPACE_PER_DAY} invitations a day`,
      429
    );
  }
}

/** Which of `emails` already belong to a Member (or the Owner) of the Workspace. */
async function existingMemberEmails(workspaceId: string, ownerId: string, emails: string[]) {
  if (emails.length === 0) return new Set<string>();
  const { data: users, error } = await supabase
    .from("app_user")
    .select("id, email")
    .in("email", emails);
  throwIfError(error);
  if (!users?.length) return new Set<string>();

  const { data: members, error: memberError } = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspaceId)
    .in("user_id", users.map((user) => user.id));
  throwIfError(memberError);

  const memberIds = new Set([ownerId, ...(members ?? []).map((member) => member.user_id)]);
  return new Set(users.filter((user) => memberIds.has(user.id)).map((user) => user.email!));
}

async function openInvitations(workspaceId: string, emails: string[]) {
  const byEmail = new Map<string, OpenInvitation>();
  if (emails.length === 0) return byEmail;
  const { data, error } = await supabase
    .from("workspace_invitation")
    .select("id, email, expires_at, send_count")
    .eq("workspace_id", workspaceId)
    .in("email", emails)
    .is("accepted_at", null)
    .is("cancelled_at", null);
  throwIfError(error);
  for (const row of data ?? []) byEmail.set(row.email, row);
  return byEmail;
}

/** Sends the invite email; false when the provider could not take it. The token is never logged. */
async function sendInvitationEmail(
  mailer: Mailer,
  mail: { to: string; token: string; role: RoleType; inviterName: string; workspaceName: string }
): Promise<boolean> {
  try {
    await mailer.send({
      to: mail.to,
      subject: `${mail.inviterName} invited you to ${mail.workspaceName}`,
      text:
        `${mail.inviterName} invited you to join the ${mail.workspaceName} Workspace as ${mail.role}.\n\n` +
        `Accept the invitation: ${inviteUrl(mail.token)}\n\n` +
        `The link works once, only for ${mail.to}, and expires in 7 days.`,
    });
    return true;
  } catch (err) {
    console.error("Invitation email was not delivered:", err instanceof Error ? err.message : "unknown error");
    return false;
  }
}

export type InvitationStatus = "pending" | "expired" | "not_delivered";

export interface InvitationListItem {
  id: string;
  email: string;
  role: RoleType;
  status: InvitationStatus;
  invited_by: string;
  inviter_name: string | null;
  created_at: string;
  last_sent_at: string | null;
  expires_at: string;
}

function requireNotAnonymous(isAnonymous: boolean) {
  if (isAnonymous) throw new AppError("Create an account to manage invitations", 403);
}

/** The open (not accepted, not cancelled) Invitation `id`, or 404. */
async function getOpenInvitation(id: string) {
  const { data, error } = await supabase
    .from("workspace_invitation")
    .select("id, workspace_id, expires_at")
    .eq("id", id)
    .is("accepted_at", null)
    .is("cancelled_at", null)
    .maybeSingle();
  throwIfError(error);
  return assertFound(data, "Invitation");
}

/** Open Invitations of a Workspace with a derived status and the inviter's name. Never tokens. */
export async function listInvitations(params: {
  workspaceId: string;
  actorId: string;
  actorIsAnonymous: boolean;
  now?: Date;
}): Promise<InvitationListItem[]> {
  const now = params.now ?? new Date();
  requireNotAnonymous(params.actorIsAnonymous);
  await requireWorkspaceRole(params.actorId, params.workspaceId, "admin");

  const { data, error } = await supabase
    .from("workspace_invitation")
    .select(
      "id, email, role, invited_by, created_at, last_sent_at, expires_at, inviter:app_user!workspace_invitation_invited_by_fkey(name)"
    )
    .eq("workspace_id", params.workspaceId)
    .is("accepted_at", null)
    .is("cancelled_at", null)
    .order("created_at", { ascending: false });
  throwIfError(error);

  return (data ?? []).map((row) => {
    const inviter = Array.isArray(row.inviter) ? row.inviter[0] : row.inviter;
    const status: InvitationStatus =
      new Date(row.expires_at) <= now
        ? "expired"
        : row.last_sent_at === null
          ? "not_delivered"
          : "pending";
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      status,
      invited_by: row.invited_by,
      inviter_name: inviter?.name ?? null,
      created_at: row.created_at,
      last_sent_at: row.last_sent_at,
      expires_at: row.expires_at,
    };
  });
}

/** Copy link: rotates the token (the old link stops working) and returns the new link. */
export async function createInvitationLink(params: {
  invitationId: string;
  actorId: string;
  actorIsAnonymous: boolean;
  now?: Date;
}): Promise<{ url: string }> {
  const now = params.now ?? new Date();
  requireNotAnonymous(params.actorIsAnonymous);
  const invitation = await getOpenInvitation(params.invitationId);
  await requireWorkspaceRole(params.actorId, invitation.workspace_id, "admin");
  if (new Date(invitation.expires_at) <= now) {
    throw new AppError("This Invitation has expired; resend it instead", 410);
  }

  const { token, hash } = newToken();
  const { error } = await supabase
    .from("workspace_invitation")
    .update({ token_hash: hash })
    .eq("id", invitation.id);
  throwIfError(error);
  return { url: inviteUrl(token) };
}

export const RESEND_COOLDOWN_MS = 60 * 1000;

/**
 * Resend: rotates the token, resets expiry to 7 days from now and re-emails.
 * At most once a minute per Invitation (429). A failed send leaves the
 * Invitation as Not delivered (502) and does not start the cooldown.
 */
export async function resendInvitation(params: {
  invitationId: string;
  actorId: string;
  actorIsAnonymous: boolean;
  mailer: Mailer;
  now?: Date;
}): Promise<void> {
  const now = params.now ?? new Date();
  requireNotAnonymous(params.actorIsAnonymous);

  const { data, error } = await supabase
    .from("workspace_invitation")
    .select("id, workspace_id, email, role, last_sent_at, send_count")
    .eq("id", params.invitationId)
    .is("accepted_at", null)
    .is("cancelled_at", null)
    .maybeSingle();
  throwIfError(error);
  const invitation = assertFound(data, "Invitation");
  await requireWorkspaceRole(params.actorId, invitation.workspace_id, "admin");

  if (
    invitation.last_sent_at &&
    now.getTime() - new Date(invitation.last_sent_at).getTime() < RESEND_COOLDOWN_MS
  ) {
    throw new AppError("This Invitation was sent a moment ago; wait a minute before resending", 429);
  }
  await requireSendBudget(invitation.workspace_id, 1, now);

  const [{ data: workspace, error: workspaceError }, { data: inviter, error: inviterError }] =
    await Promise.all([
      supabase.from("workspace").select("name").eq("id", invitation.workspace_id).maybeSingle(),
      supabase.from("app_user").select("name").eq("id", params.actorId).maybeSingle(),
    ]);
  throwIfError(workspaceError);
  throwIfError(inviterError);

  const { token, hash } = newToken();
  const { error: updateError } = await supabase
    .from("workspace_invitation")
    .update({
      token_hash: hash,
      expires_at: new Date(now.getTime() + INVITATION_LIFETIME_MS).toISOString(),
      last_sent_at: null,
    })
    .eq("id", invitation.id);
  throwIfError(updateError);

  const delivered = await sendInvitationEmail(params.mailer, {
    to: invitation.email,
    token,
    role: invitation.role,
    inviterName: inviter?.name ?? "A teammate",
    workspaceName: assertFound(workspace, "Workspace").name,
  });
  if (!delivered) throw new AppError("The invitation email could not be delivered", 502);

  const { error: sentError } = await supabase
    .from("workspace_invitation")
    .update({ last_sent_at: now.toISOString(), send_count: invitation.send_count + 1 })
    .eq("id", invitation.id);
  throwIfError(sentError);
}

/** Cancel: the Invitation becomes unusable and leaves the open list, so the email can be invited again. */
export async function cancelInvitation(params: {
  invitationId: string;
  actorId: string;
  actorIsAnonymous: boolean;
}): Promise<void> {
  requireNotAnonymous(params.actorIsAnonymous);
  const invitation = await getOpenInvitation(params.invitationId);
  await requireWorkspaceRole(params.actorId, invitation.workspace_id, "admin");

  const { error } = await supabase
    .from("workspace_invitation")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("id", invitation.id)
    .is("accepted_at", null)
    .is("cancelled_at", null);
  throwIfError(error);
}

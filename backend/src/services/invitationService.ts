import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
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

/** AES-256-GCM key: INVITATION_TOKEN_KEY when set, otherwise derived from the service-role key. */
function sealKey() {
  // `||`, not `??`: a blank variable counts as unset.
  const own = process.env.INVITATION_TOKEN_KEY?.trim();
  const secret = own || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return createHash("sha256").update(`invitation-token:${secret}`).digest();
}

function sealToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealKey(), iv);
  const body = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** The token inside `sealed`, or null when it is missing or the key changed. */
function openToken(sealed: string | null): string | null {
  if (!sealed) return null;
  try {
    const raw = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", sealKey(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** A fresh token (32 random bytes), the sha256 hash used to look it up, and its encrypted copy. */
function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token), sealed: sealToken(token) };
}

function inviteUrl(token: string) {
  const base = (process.env.FRONTEND_URL ?? "http://localhost:5173").replace(/\/$/, "");
  return `${base}/invite/${token}`;
}

/** An embedded to-one relation, which the client types as possibly a list. */
const one = <T>(value: T | T[] | null): T | null => (Array.isArray(value) ? (value[0] ?? null) : value);

function throwIfError(error: { message: string } | null): void {
  if (error) throw new AppError(error.message, 500);
}

interface SendContext {
  workspaceName: string;
  ownerId: string;
  inviterName: string;
}

/** What every invite email needs: the Workspace and who is inviting ("A teammate" when unnamed). */
async function loadSendContext(workspaceId: string, actorId: string): Promise<SendContext> {
  const [{ data: workspace, error: workspaceError }, { data: inviter, error: inviterError }] =
    await Promise.all([
      supabase.from("workspace").select("name, owner_user_id").eq("id", workspaceId).maybeSingle(),
      supabase.from("app_user").select("name").eq("id", actorId).maybeSingle(),
    ]);
  throwIfError(workspaceError);
  throwIfError(inviterError);
  const row = assertFound(workspace, "Workspace");
  return {
    workspaceName: row.name,
    ownerId: row.owner_user_id,
    inviterName: inviter?.name ?? "A teammate",
  };
}

const expiryFrom = (now: Date) => new Date(now.getTime() + INVITATION_LIFETIME_MS).toISOString();

/** Rotates the Invitation's token (the old link stops working) along with any `fields`; returns the new token. */
async function rotateToken(invitationId: string, fields: Record<string, unknown> = {}) {
  const { token, hash, sealed } = newToken();
  const { error } = await supabase
    .from("workspace_invitation")
    .update({ ...fields, token_hash: hash, token_sealed: sealed })
    .eq("id", invitationId);
  throwIfError(error);
  return token;
}

/** Records a delivered send. */
async function recordSent(invitationId: string, sendCount: number, now: Date) {
  const { error } = await supabase
    .from("workspace_invitation")
    .update({ last_sent_at: now.toISOString(), send_count: sendCount + 1 })
    .eq("id", invitationId);
  throwIfError(error);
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

  const context = await loadSendContext(workspaceId, actorId);

  const memberEmails = await existingMemberEmails(workspaceId, context.ownerId, valid);
  const openByEmail = await openInvitations(workspaceId, valid);

  // Only addresses that will get an email count towards the cap.
  const toSend = valid.filter((email) => {
    const open = openByEmail.get(email);
    return !memberEmails.has(email) && !(open && new Date(open.expires_at) > now);
  });
  await reserveSends(workspaceId, toSend.length, now);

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

    const open = openByEmail.get(email);
    let token: string;
    let invitation: { id: string; send_count: number };

    if (open) {
      if (new Date(open.expires_at) > now) {
        results.push({ email, result: "already_invited" });
        continue;
      }
      // Expired: the same Invitation gets a new token and a new week.
      token = await rotateToken(open.id, {
        expires_at: expiryFrom(now),
        role,
        invited_by: actorId,
        last_sent_at: null,
      });
      invitation = open;
    } else {
      const fresh = newToken();
      token = fresh.token;
      const { data, error } = await supabase
        .from("workspace_invitation")
        .insert({
          workspace_id: workspaceId,
          email,
          role,
          token_hash: fresh.hash,
          token_sealed: fresh.sealed,
          invited_by: actorId,
          expires_at: expiryFrom(now),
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

    const delivered = await sendInvitationEmail(mailer, context, { to: email, token, role });
    if (delivered) await recordSent(invitation.id, invitation.send_count, now);
    // An expired Invitation that was re-sent is still reported as already invited.
    const sent: InviteResult = open ? "already_invited" : "invited";
    results.push({ email, result: delivered ? sent : "not_delivered" });
  }

  return { results };
}

/**
 * Counts `count` emails against the Workspace's daily cap before they are sent;
 * 429 (and nothing counted) when they don't all fit. A reserved send counts
 * even if the provider then refuses it.
 */
async function reserveSends(workspaceId: string, count: number, now: Date) {
  if (count === 0) return;
  const { data: reserved, error } = await supabase.rpc("reserve_invitation_sends", {
    p_workspace_id: workspaceId,
    p_count: count,
    p_limit: MAX_SENDS_PER_WORKSPACE_PER_DAY,
    p_now: now.toISOString(),
  });
  throwIfError(error);
  if (!reserved) {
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
  context: SendContext,
  mail: { to: string; token: string; role: RoleType }
): Promise<boolean> {
  try {
    await mailer.send({
      to: mail.to,
      subject: `${context.inviterName} invited you to ${context.workspaceName}`,
      text:
        `${context.inviterName} invited you to join the ${context.workspaceName} Workspace as ${mail.role}.\n\n` +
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
    .select("id, workspace_id, email, role, expires_at, token_sealed, send_count")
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
      inviter_name: one(row.inviter)?.name ?? null,
      created_at: row.created_at,
      last_sent_at: row.last_sent_at,
      expires_at: row.expires_at,
    };
  });
}

/** Copy link: returns the Invitation's current link, the same one that was emailed. */
export async function getInvitationLink(params: {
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

  // Older Invitations have no sealed copy: they get a fresh token once.
  const token = openToken(invitation.token_sealed) ?? (await rotateToken(invitation.id));
  return { url: inviteUrl(token) };
}

export const RESEND_COOLDOWN_MS = 60 * 1000;

/**
 * Resend: re-emails a new link and resets expiry to 7 days from now.
 * At most once a minute per Invitation (429): the cooldown is claimed with one
 * conditional update before sending, so concurrent or failed sends cannot
 * bypass it. The new token and Sent time are stored only once the email was
 * delivered, so a refused send (502) leaves the previously delivered link
 * working and the Invitation's status as it was.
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

  const invitation = await getOpenInvitation(params.invitationId);
  await requireWorkspaceRole(params.actorId, invitation.workspace_id, "admin");
  const context = await loadSendContext(invitation.workspace_id, params.actorId);

  // Claim the cooldown: only one caller can move resend_claimed_at forward.
  const claimedAt = now.toISOString();
  const cutoff = new Date(now.getTime() - RESEND_COOLDOWN_MS).toISOString();
  const { data: claimed, error: claimError } = await supabase
    .from("workspace_invitation")
    .update({ resend_claimed_at: claimedAt })
    .eq("id", invitation.id)
    .is("accepted_at", null)
    .is("cancelled_at", null)
    .or(`resend_claimed_at.is.null,resend_claimed_at.lte.${cutoff}`)
    .or(`last_sent_at.is.null,last_sent_at.lte.${cutoff}`)
    .select("id");
  throwIfError(claimError);
  if (!claimed?.length) {
    throw new AppError("This Invitation was sent a moment ago; wait a minute before resending", 429);
  }

  try {
    await reserveSends(invitation.workspace_id, 1, now);
  } catch (err) {
    // Nothing was sent, so give the cooldown back.
    await supabase
      .from("workspace_invitation")
      .update({ resend_claimed_at: null })
      .eq("id", invitation.id)
      .eq("resend_claimed_at", claimedAt);
    throw err;
  }

  const { token, hash, sealed } = newToken();
  const delivered = await sendInvitationEmail(params.mailer, context, {
    to: invitation.email,
    token,
    role: invitation.role,
  });
  if (!delivered) throw new AppError("The invitation email could not be delivered", 502);

  const { error: updateError } = await supabase
    .from("workspace_invitation")
    .update({
      token_hash: hash,
      token_sealed: sealed,
      expires_at: expiryFrom(now),
      last_sent_at: claimedAt,
      send_count: invitation.send_count + 1,
    })
    .eq("id", invitation.id);
  throwIfError(updateError);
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

export type InvitationLinkStatus = "pending" | "expired" | "cancelled" | "used";

interface TokenInvitation {
  id: string;
  workspace_id: string;
  email: string;
  role: RoleType;
  expires_at: string;
  accepted_at: string | null;
  accepted_by: string | null;
  cancelled_at: string | null;
  inviter: { name: string | null } | { name: string | null }[] | null;
  workspace: { name: string } | { name: string }[] | null;
}

/** The Invitation behind `token` (404 when no Invitation has it). */
async function getInvitationByToken(token: string): Promise<TokenInvitation> {
  const { data, error } = await supabase
    .from("workspace_invitation")
    .select(
      "id, workspace_id, email, role, expires_at, accepted_at, accepted_by, cancelled_at, inviter:app_user!workspace_invitation_invited_by_fkey(name), workspace:workspace_id(name)"
    )
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  throwIfError(error);
  return assertFound(data as TokenInvitation | null, "Invitation");
}

function linkStatus(invitation: TokenInvitation, now: Date): InvitationLinkStatus {
  if (invitation.accepted_at) return "used";
  if (invitation.cancelled_at) return "cancelled";
  if (new Date(invitation.expires_at) <= now) return "expired";
  return "pending";
}

/** `ab@x.com` becomes `a**@x.com`: enough to recognise, not enough to learn. */
function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local[0]}${"*".repeat(Math.max(local.length - 1, 2))}@${domain}`;
}

export interface InvitationPreview {
  /** Lets a Member who reopens the link go straight to the Workspace. */
  workspaceId: string;
  workspaceName: string;
  inviterName: string;
  role: RoleType;
  maskedEmail: string;
  status: InvitationLinkStatus;
  accountExists: boolean;
}

/**
 * The signed-in, non-anonymous caller accepts the Invitation behind `token`
 * and joins its Workspace with the Invitation's Role (never one from the
 * request), without any Project Role. The caller's confirmed email must be the
 * Invitation's. Claiming and joining happen in one database transaction. A
 * caller who is already a Member keeps their Role, and the one who accepted
 * succeeds again for as long as they stay a Member. Errors: 404 unknown token,
 * 410 expired / cancelled / used by someone else (or by a Member since
 * removed), 403 anonymous or wrong account.
 */
export async function acceptInvitation(params: {
  token: string;
  userId: string;
  isAnonymous: boolean;
  now?: Date;
}): Promise<{ workspaceId: string }> {
  const now = params.now ?? new Date();
  if (params.isAnonymous) {
    throw new AppError("Leave the demo and sign in with your own account to accept", 403);
  }
  const invitation = await getInvitationByToken(params.token);
  const status = linkStatus(invitation, now);
  const isRepeat = status === "used" && invitation.accepted_by === params.userId;
  if (status !== "pending" && !isRepeat) {
    throw new AppError("This invitation is no longer valid", 410);
  }

  if (!isRepeat) {
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(params.userId);
    if (authError) throw new AppError(authError.message, 500);
    const user = authUser.user;
    if (!user?.email_confirmed_at || user.email?.trim().toLowerCase() !== invitation.email) {
      throw new AppError("This invitation was sent to a different email address", 403);
    }
  }

  const { data: joined, error } = await supabase.rpc("accept_workspace_invitation", {
    p_invitation_id: invitation.id,
    p_user_id: params.userId,
    p_now: now.toISOString(),
  });
  throwIfError(error);
  if (!joined) throw new AppError("This invitation is no longer valid", 410);
  return { workspaceId: invitation.workspace_id };
}

/** What the invite page shows its token holder; needs no sign-in. */
export async function previewInvitation(params: { token: string; now?: Date }): Promise<InvitationPreview> {
  const invitation = await getInvitationByToken(params.token);
  const { data: account, error } = await supabase
    .from("app_user")
    .select("id")
    .eq("email", invitation.email)
    .maybeSingle();
  throwIfError(error);
  return {
    workspaceId: invitation.workspace_id,
    workspaceName: one(invitation.workspace)?.name ?? "",
    inviterName: one(invitation.inviter)?.name ?? "A teammate",
    role: invitation.role,
    maskedEmail: maskEmail(invitation.email),
    status: linkStatus(invitation, params.now ?? new Date()),
    accountExists: account !== null,
  };
}

/**
 * Creates the account for the Invitation's email, already confirmed: holding
 * the link proves inbox ownership, so no confirmation email is sent. The
 * caller then signs in with the chosen password and accepts as usual. Any
 * existing account for the email, confirmed or not, gets 409 (an unconfirmed
 * one must confirm through its own email, so no duplicate and no takeover).
 * Errors: 404 unknown token, 410 expired / cancelled / used, 400 bad input.
 */
export async function signUpFromInvitation(params: {
  token: string;
  name: unknown;
  password: unknown;
  now?: Date;
}): Promise<{ email: string }> {
  const invitation = await getInvitationByToken(params.token);
  if (linkStatus(invitation, params.now ?? new Date()) !== "pending") {
    throw new AppError("This invitation is no longer valid", 410);
  }
  const name = typeof params.name === "string" ? params.name.trim() : "";
  if (!name) throw new AppError("Enter your name", 400);
  if (typeof params.password !== "string" || !params.password) {
    throw new AppError("Choose a password", 400);
  }

  const { error } = await supabase.auth.admin.createUser({
    email: invitation.email,
    password: params.password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) {
    if (error.code === "email_exists" || error.code === "user_already_exists") {
      throw new AppError("An account already exists for this email address", 409);
    }
    if (error.code === "weak_password") throw new AppError(error.message, 400);
    throw new AppError(error.message, 500);
  }
  return { email: invitation.email };
}

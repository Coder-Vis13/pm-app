import { randomUUID } from "crypto";
import { supabase } from "../lib/supabaseClient";
import { AppError, assertFound } from "../lib/errors";
import {
  assertRoleType,
  effectiveWorkspaceRole,
  requireWorkspaceAccess,
  requireWorkspaceRole,
} from "./accessService";
import type { RoleType } from "../types/database";

/** The Workspace Owner's user ID; 404 if the Workspace doesn't exist. */
async function getWorkspaceOwnerId(workspaceId: string) {
  const { data, error } = await supabase
    .from("workspace")
    .select("owner_user_id")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return assertFound(data, "Workspace").owner_user_id;
}

async function requireWorkspaceOwner(userId: string, workspaceId: string) {
  await requireWorkspaceAccess(userId, workspaceId);

  if ((await getWorkspaceOwnerId(workspaceId)) !== userId) {
    throw new AppError("Only the workspace owner can perform this action", 403);
  }
}

/**
 * An access token outlives a purged account (an expired Demo Visitor, §5.5,
 * edge case 8): a 401 makes the frontend sign that caller out. Only called
 * once the caller turns out to have no Workspace, so normal requests skip it.
 */
async function requireAccount(userId: string) {
  const { data, error } = await supabase
    .from("app_user")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  if (!data) throw new AppError("This account no longer exists", 401);
}

/** The caller's Workspaces, oldest first, each with the caller's Workspace `role` (the Owner's is always Admin). */
export async function listWorkspaces(userId: string) {
  const [ownedResult, membershipsResult] = await Promise.all([
    supabase.from("workspace").select("*").eq("owner_user_id", userId),
    supabase
      .from("workspace_members")
      .select("role, workspace:workspace_id(*)")
      .eq("user_id", userId),
  ]);

  const { data: owned, error: ownedError } = ownedResult;
  const { data: memberships, error: memberError } = membershipsResult;

  if (ownedError) throw new AppError(ownedError.message, 500);
  if (memberError) throw new AppError(memberError.message, 500);

  type WorkspaceRow = NonNullable<(typeof owned)[number]>;
  const memberRoles = new Map<string, RoleType>();
  const byId = new Map<string, WorkspaceRow>();
  for (const row of memberships ?? []) {
    const workspace = row.workspace as WorkspaceRow | null;
    if (!workspace) continue;
    byId.set(workspace.id, workspace);
    memberRoles.set(workspace.id, row.role as RoleType);
  }
  for (const workspace of owned ?? []) byId.set(workspace.id, workspace);
  if (byId.size === 0) await requireAccount(userId);

  const withRoles = Array.from(byId.values()).map((workspace) => ({
    ...workspace,
    // Non-null: the caller owns or is a Member of each of these Workspaces.
    role: effectiveWorkspaceRole(
      userId,
      workspace.owner_user_id,
      memberRoles.get(workspace.id) ?? null
    )!,
  }));

  return withRoles.sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
}

/** The ID of the Workspace `userId` owns; each account owns at most one. */
export async function getOwnedWorkspaceId(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("workspace")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  if (!data) await requireAccount(userId);
  return assertFound(data, "Workspace").id;
}

export async function getWorkspaceById(workspaceId: string, userId: string) {
  await requireWorkspaceAccess(userId, workspaceId);

  const { data, error } = await supabase
    .from("workspace")
    .select("*")
    .eq("id", workspaceId)
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * The Workspace's Members with their Workspace Roles; any Member may read them.
 * `is_owner` marks the Workspace Owner, whose `role` is always Admin.
 */
export async function listWorkspaceMembers(workspaceId: string, userId: string) {
  await requireWorkspaceAccess(userId, workspaceId);

  const [members, ownerUserId] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("id, workspace_id, user_id, role, app_user(id, name, email, job_role_id)")
      .eq("workspace_id", workspaceId),
    getWorkspaceOwnerId(workspaceId),
  ]);

  if (members.error) throw new AppError(members.error.message, 500);

  return (members.data ?? []).map((member) => ({
    ...member,
    // Non-null: every row is a Workspace Member with a Role.
    role: effectiveWorkspaceRole(member.user_id, ownerUserId, member.role as RoleType)!,
    is_owner: member.user_id === ownerUserId,
  }));
}

/** Sets `memberUserId`'s Workspace Role to `role` and returns their Workspace Member row. */
export async function changeWorkspaceMemberRole(
  workspaceId: string,
  actorId: string,
  memberUserId: string,
  role: unknown
) {
  await requireWorkspaceRole(actorId, workspaceId, "admin");
  const newRole = assertRoleType(role);

  if ((await getWorkspaceOwnerId(workspaceId)) === memberUserId) {
    throw new AppError("The Workspace Owner's Role can't be changed", 403);
  }

  const { data, error } = await supabase
    .from("workspace_members")
    .update({ role: newRole })
    .eq("workspace_id", workspaceId)
    .eq("user_id", memberUserId)
    .select("id, workspace_id, user_id, role")
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return assertFound(data, "Workspace Member");
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new AppError(error.message, 500);
}

/** Drops `userId`'s Task assignments and Project memberships in `workspaceId`'s Projects. */
async function removeAssignmentsAndProjectMemberships(workspaceId: string, userId: string) {
  const { data: projects, error: projectError } = await supabase
    .from("project")
    .select("id")
    .eq("workspace_id", workspaceId);
  throwIfError(projectError);
  const projectIds = (projects ?? []).map((project) => project.id);
  if (projectIds.length === 0) return;

  const { data: tasks, error: taskError } = await supabase
    .from("task")
    .select("id")
    .in("project_id", projectIds);
  throwIfError(taskError);
  const taskIds = (tasks ?? []).map((task) => task.id);

  if (taskIds.length > 0) {
    const { error } = await supabase
      .from("task_assignees")
      .delete()
      .eq("user_id", userId)
      .in("task_id", taskIds);
    throwIfError(error);
  }

  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("user_id", userId)
    .in("project_id", projectIds);
  throwIfError(error);
}

/**
 * Removes `memberUserId` from the Workspace: a Workspace Admin removes anyone,
 * and any Member removes themselves (leave). The Workspace Owner can never go.
 * Also drops the person's Project memberships and Task assignments in this
 * Workspace's Projects; their Task History and everything elsewhere stays.
 */
export async function removeWorkspaceMember(
  workspaceId: string,
  actorId: string,
  memberUserId: string
) {
  await requireWorkspaceAccess(actorId, workspaceId);

  if ((await getWorkspaceOwnerId(workspaceId)) === memberUserId) {
    throw new AppError("The Workspace Owner can't be removed or leave the Workspace", 403);
  }
  if (actorId !== memberUserId) {
    await requireWorkspaceRole(actorId, workspaceId, "admin");
  }

  const { data: member, error: memberError } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", memberUserId)
    .maybeSingle();
  throwIfError(memberError);
  assertFound(member, "Workspace Member");

  await removeAssignmentsAndProjectMemberships(workspaceId, memberUserId);

  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", memberUserId);
  throwIfError(error);
}

export async function createWorkspace(userId: string, name: string) {
  const { data: workspace, error } = await supabase
    .from("workspace")
    .insert({ name, owner_user_id: userId })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new AppError("You already own a workspace", 400);
    }
    throw new AppError(error.message, 500);
  }

  const { error: memberError } = await supabase.from("workspace_members").insert({
    id: randomUUID(),
    workspace_id: workspace.id,
    user_id: userId,
    role: "admin",
  });

  if (memberError) throw new AppError(memberError.message, 500);

  return workspace;
}

export async function updateWorkspace(
  workspaceId: string,
  userId: string,
  name: string
) {
  await requireWorkspaceOwner(userId, workspaceId);

  const { data, error } = await supabase
    .from("workspace")
    .update({ name })
    .eq("id", workspaceId)
    .select()
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

export async function deleteWorkspace(workspaceId: string, userId: string) {
  await requireWorkspaceOwner(userId, workspaceId);

  const { count, error: countError } = await supabase
    .from("project")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false);

  if (countError) throw new AppError(countError.message, 500);
  if (count && count > 0) {
    throw new AppError("Cannot delete workspace with active projects", 400);
  }

  const { error } = await supabase
    .from("workspace")
    .delete()
    .eq("id", workspaceId);

  if (error) throw new AppError(error.message, 500);
}

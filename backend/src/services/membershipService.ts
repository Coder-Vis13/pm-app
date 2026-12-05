import { supabase } from "../lib/supabaseClient";
import { AppError, assertFound } from "../lib/errors";
import {
  getProject,
  requireProjectAccess,
  requireProjectManager,
} from "./accessService";

const PROJECT_ROLES: readonly string[] = ["admin", "editor", "viewer"];

//Deletes member row + cleans task_assignees for all project tasks
export async function removeUserFromProject(userId: string, projectId: string) {
  const { error: memberError } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", userId);

  if (memberError) throw new AppError(memberError.message, 500);

  // Remove assignee from all tasks in this project
  const { data: tasks, error: taskError } = await supabase
    .from("task")
    .select("id")
    .eq("project_id", projectId)
    .eq("is_deleted", false);

  if (taskError) throw new AppError(taskError.message, 500);

  const taskIds = (tasks ?? []).map((t) => t.id);
  if (taskIds.length === 0) return;

  const { error: assigneeError } = await supabase
    .from("task_assignees")
    .delete()
    .eq("user_id", userId)
    .in("task_id", taskIds);

  if (assigneeError) throw new AppError(assigneeError.message, 500);
}

//Project Admin or Workspace Admin only. upserts project_members with role
export async function addProjectMember(
  projectId: string,
  actorId: string,
  newUserId: string,
  role: "admin" | "editor" | "viewer"
) {
  await requireProjectManager(actorId, projectId);

  if (!PROJECT_ROLES.includes(role)) {
    throw new AppError("Role must be admin, editor or viewer", 400);
  }

  // The DB trigger check_project_member_workspace also blocks this, but as a 500.
  const project = assertFound(await getProject(projectId), "Project");
  const { data: workspaceMember, error: workspaceMemberError } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", project.workspace_id ?? "")
    .eq("user_id", newUserId)
    .maybeSingle();

  if (workspaceMemberError) throw new AppError(workspaceMemberError.message, 500);
  if (!project.workspace_id || !workspaceMember) {
    throw new AppError("Only Workspace Members can be added to a Project", 400);
  }

  const { data, error } = await supabase
    .from("project_members")
    .upsert(
      {
        project_id: projectId,
        user_id: newUserId,
        role,
      },
      { onConflict: "project_id,user_id" }
    )
    .select()
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

export async function listProjectMembers(
  projectId: string,
  userId: string
) {
  await requireProjectAccess(userId, projectId, "viewer");

  const { data, error } = await supabase
    .from("project_members")
    .select(
      "id, project_id, user_id, role, app_user(id, name, email, job_role_id)"
    )
    .eq("project_id", projectId);

  if (error) {
    throw new AppError(error.message, 500);
  }

  return data ?? [];
}
-- Creating a Project inserted the Project, then its creator's project_members
-- row in a separate request. When the second insert failed, the Project was
-- left with no members. Both inserts now run in one function, so one
-- transaction: a failed member insert rolls back the Project too. Safe to re-run.
create or replace function public.create_project(
  p_name text,
  p_description text,
  p_workspace_id uuid,
  p_user_id uuid
)
 returns public.project
 language plpgsql
as $function$
declare
  v_project public.project;
begin
  insert into public.project (name, description, workspace_id, created_by)
  values (p_name, p_description, p_workspace_id, p_user_id)
  returning * into v_project;

  insert into public.project_members (project_id, user_id, role)
  values (v_project.id, p_user_id, 'admin');

  return v_project;
end;
$function$;

-- Only the backend creates Projects, after checking Workspace access.
revoke execute on function public.create_project(text, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.create_project(text, text, uuid, uuid) to service_role;

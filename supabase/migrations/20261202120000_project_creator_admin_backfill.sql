-- Backfill: every active Project without a Project Admin gets its creator as Admin.
--
-- Why: until now the creator of a Project became its Editor, and nothing ever
-- granted Project Admin, so no Project could have its Members managed or be
-- deleted. New Projects now make their creator Admin (projectService.createProject);
-- this fixes existing ones. See GLOSSARY.md (Role) and
-- docs/design/demo-auth-invitations.md §2 / §11.5.
--
-- Safe to re-run: it only touches Projects that still have no Admin.
-- Skips creators who are no longer Workspace Members (the
-- project_member_workspace_check trigger would reject them anyway); Workspace
-- Admins can manage those Projects instead.

insert into public.project_members (project_id, user_id, role)
select p.id, p.created_by, 'admin'::public.role_type
from public.project p
where p.is_deleted = false
  and p.created_by is not null
  and not exists (
    select 1
    from public.project_members pm
    where pm.project_id = p.id
      and pm.role = 'admin'
  )
  and exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p.workspace_id
      and wm.user_id = p.created_by
  )
on conflict (project_id, user_id) do update
  set role = excluded.role;

-- Accepting claims the Invitation and joins the Workspace in one transaction.
-- The row lock makes a second accept (a double-click, a retry) wait for the
-- first, then succeed only if that same user is still a Member: a removed
-- Member cannot rejoin with a used link. The caller (the backend) has already
-- checked that the user's confirmed email is the Invitation's.
create or replace function public.accept_workspace_invitation(
  p_invitation_id uuid, p_user_id uuid, p_now timestamptz
) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  invitation public.workspace_invitation;
begin
  select * into invitation from public.workspace_invitation where id = p_invitation_id for update;
  if not found or invitation.cancelled_at is not null then
    return false;
  end if;

  if invitation.accepted_at is not null then
    return invitation.accepted_by = p_user_id and exists (
      select 1 from public.workspace_members
      where workspace_id = invitation.workspace_id and user_id = p_user_id
    );
  end if;

  if invitation.expires_at <= p_now then
    return false;
  end if;

  update public.workspace_invitation
    set accepted_at = p_now, accepted_by = p_user_id
    where id = p_invitation_id;
  -- An existing Member keeps their Role.
  insert into public.workspace_members (workspace_id, user_id, role)
    values (invitation.workspace_id, p_user_id, invitation.role)
    on conflict (workspace_id, user_id) do nothing;
  return true;
end;
$$;

revoke all on function public.accept_workspace_invitation(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.accept_workspace_invitation(uuid, uuid, timestamptz) to service_role;

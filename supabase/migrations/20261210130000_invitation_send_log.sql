-- The daily cap counts emails, not Invitations, so each send is logged. The
-- backend reserves its slots before sending, through one function that
-- serialises callers per Workspace, so parallel requests cannot pass the cap.
create table if not exists public.workspace_invitation_send (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspace(id) on delete cascade,
  sent_at timestamptz not null
);

create index if not exists workspace_invitation_send_recent
  on public.workspace_invitation_send (workspace_id, sent_at);

alter table public.workspace_invitation_send enable row level security;
revoke all on table public.workspace_invitation_send from anon, authenticated;
grant select, insert, delete on table public.workspace_invitation_send to service_role;

-- Logs p_count sends and returns true, or logs nothing and returns false when
-- they would take the 24 hours before p_now past p_limit.
create or replace function public.reserve_invitation_sends(
  p_workspace_id uuid, p_count integer, p_limit integer, p_now timestamptz
) returns boolean
language plpgsql
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_workspace_id::text, 0));
  if (select count(*) from public.workspace_invitation_send
      where workspace_id = p_workspace_id and sent_at > p_now - interval '24 hours') + p_count > p_limit then
    return false;
  end if;
  insert into public.workspace_invitation_send (workspace_id, sent_at)
    select p_workspace_id, p_now from pg_catalog.generate_series(1, p_count);
  return true;
end;
$$;

revoke all on function public.reserve_invitation_sends(uuid, integer, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.reserve_invitation_sends(uuid, integer, integer, timestamptz) to service_role;

-- The Resend cooldown is claimed here, so last_sent_at only ever records an
-- email that was actually handed to the provider.
alter table public.workspace_invitation add column if not exists resend_claimed_at timestamptz;

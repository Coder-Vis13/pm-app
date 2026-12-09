-- Invitations: a Workspace Admin invites an email address to join the Workspace
-- with a Workspace Role. Only the backend (service role) reads or writes this
-- table: RLS is on and there are no policies, so the anon key sees nothing.
-- Status (pending / expired / accepted / cancelled) is derived, never stored.
create table if not exists public.workspace_invitation (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspace(id) on delete cascade,
  -- Stored lowercased and trimmed.
  email text not null check (email = lower(btrim(email))),
  role public.role_type not null default 'editor',
  -- sha256 (hex) of a 32-byte random token. The raw token is never stored.
  token_hash text not null unique,
  invited_by uuid not null references public.app_user(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  -- Null means the email was never delivered.
  last_sent_at timestamptz,
  send_count integer not null default 0,
  accepted_by uuid references public.app_user(id),
  accepted_at timestamptz,
  cancelled_at timestamptz
);

-- One open (not accepted, not cancelled) Invitation per Workspace and email.
create unique index if not exists workspace_invitation_one_open_per_email
  on public.workspace_invitation (workspace_id, email)
  where accepted_at is null and cancelled_at is null;

alter table public.workspace_invitation enable row level security;
revoke all on table public.workspace_invitation from anon, authenticated;
grant select, insert, update, delete on table public.workspace_invitation to service_role;

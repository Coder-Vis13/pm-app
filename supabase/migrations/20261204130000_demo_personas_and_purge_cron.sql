-- Data that `supabase db pull` does not capture (spec §5.7 #3 and #6).
-- Idempotent: safe to re-run against a database that already has these rows.

-- Five demo personas (spec §5.4). app_user has no FK to auth.users, so
-- personas need no auth accounts. Workspace Roles are applied by the seed
-- service, not here.
insert into public.app_user (id, name, email, job_role_id)
values
  ('22222222-2222-2222-2222-222222222222', 'Priya Nair',  'priya.nair@example.invalid',  'frontend_engineer'),
  ('33333333-3333-3333-3333-333333333333', 'Mateo Silva', 'mateo.silva@example.invalid', 'backend_engineer'),
  ('44444444-4444-4444-4444-444444444444', 'Jordan Lee',  'jordan.lee@example.invalid',  'qa_engineer'),
  ('55555555-5555-5555-5555-555555555555', 'Lina Patel',  'lina.patel@example.invalid',  'designer'),
  ('66666666-6666-6666-6666-666666666666', 'Noah Kim',    'noah.kim@example.invalid',    'marketing_manager')
on conflict (id) do update
  set name        = excluded.name,
      email       = excluded.email,
      job_role_id = excluded.job_role_id;

-- Daily expiry purge at 03:17 UTC (spec §5.5). cron.schedule upserts by job name.
select cron.schedule(
  'purge-expired-demo-users',
  '17 3 * * *',
  'select public.purge_expired_demo_users()'
);

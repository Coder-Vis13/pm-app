-- `supabase db pull` captured the purge functions but not their privileges, so a
-- fresh stack let anon/authenticated call them via the public API. Restore the
-- live state (spec §5.5): execute for service_role only. Idempotent.

revoke execute on function public.purge_workspace_data(uuid) from public, anon, authenticated;
revoke execute on function public.purge_expired_demo_users(interval) from public, anon, authenticated;

grant execute on function public.purge_workspace_data(uuid) to service_role;
grant execute on function public.purge_expired_demo_users(interval) to service_role;

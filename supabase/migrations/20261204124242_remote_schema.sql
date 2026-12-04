create extension if not exists "pg_cron" with schema "pg_catalog";

drop policy "allow all for demo" on "public"."app_user";

drop policy "allow all for demo" on "public"."cryptographic_audit_log";

drop policy "allow all for demo" on "public"."delay_cause";

drop policy "allow all for demo" on "public"."project";

drop policy "project members can access project" on "public"."project";

drop policy "allow all for demo" on "public"."project_members";

drop policy "allow all for demo" on "public"."section";

drop policy "project members can access sections" on "public"."section";

drop policy "allow all for demo" on "public"."task";

drop policy "project members can access tasks" on "public"."task";

drop policy "allow all for demo" on "public"."task_assignees";

drop policy "project members can access task assignees" on "public"."task_assignees";

drop policy "allow all for demo" on "public"."task_comments";

drop policy "allow all for demo" on "public"."task_dependencies";

drop policy "project members can access dependencies" on "public"."task_dependencies";

drop policy "allow all for demo" on "public"."task_history";

drop policy "allow all for demo" on "public"."workspace";

drop policy "allow all for demo" on "public"."workspace_members";

revoke references on table "public"."app_user" from "anon";

revoke trigger on table "public"."app_user" from "anon";

revoke truncate on table "public"."app_user" from "anon";

revoke references on table "public"."app_user" from "authenticated";

revoke trigger on table "public"."app_user" from "authenticated";

revoke truncate on table "public"."app_user" from "authenticated";

revoke references on table "public"."cryptographic_audit_log" from "anon";

revoke trigger on table "public"."cryptographic_audit_log" from "anon";

revoke truncate on table "public"."cryptographic_audit_log" from "anon";

revoke references on table "public"."cryptographic_audit_log" from "authenticated";

revoke trigger on table "public"."cryptographic_audit_log" from "authenticated";

revoke truncate on table "public"."cryptographic_audit_log" from "authenticated";

revoke references on table "public"."delay_cause" from "anon";

revoke trigger on table "public"."delay_cause" from "anon";

revoke truncate on table "public"."delay_cause" from "anon";

revoke references on table "public"."delay_cause" from "authenticated";

revoke trigger on table "public"."delay_cause" from "authenticated";

revoke truncate on table "public"."delay_cause" from "authenticated";

revoke references on table "public"."project" from "anon";

revoke trigger on table "public"."project" from "anon";

revoke truncate on table "public"."project" from "anon";

revoke references on table "public"."project" from "authenticated";

revoke trigger on table "public"."project" from "authenticated";

revoke truncate on table "public"."project" from "authenticated";

revoke references on table "public"."project_members" from "anon";

revoke trigger on table "public"."project_members" from "anon";

revoke truncate on table "public"."project_members" from "anon";

revoke references on table "public"."project_members" from "authenticated";

revoke trigger on table "public"."project_members" from "authenticated";

revoke truncate on table "public"."project_members" from "authenticated";

revoke references on table "public"."section" from "anon";

revoke trigger on table "public"."section" from "anon";

revoke truncate on table "public"."section" from "anon";

revoke references on table "public"."section" from "authenticated";

revoke trigger on table "public"."section" from "authenticated";

revoke truncate on table "public"."section" from "authenticated";

revoke references on table "public"."task" from "anon";

revoke trigger on table "public"."task" from "anon";

revoke truncate on table "public"."task" from "anon";

revoke references on table "public"."task" from "authenticated";

revoke trigger on table "public"."task" from "authenticated";

revoke truncate on table "public"."task" from "authenticated";

revoke references on table "public"."task_assignees" from "anon";

revoke trigger on table "public"."task_assignees" from "anon";

revoke truncate on table "public"."task_assignees" from "anon";

revoke references on table "public"."task_assignees" from "authenticated";

revoke trigger on table "public"."task_assignees" from "authenticated";

revoke truncate on table "public"."task_assignees" from "authenticated";

revoke references on table "public"."task_comments" from "anon";

revoke trigger on table "public"."task_comments" from "anon";

revoke truncate on table "public"."task_comments" from "anon";

revoke references on table "public"."task_comments" from "authenticated";

revoke trigger on table "public"."task_comments" from "authenticated";

revoke truncate on table "public"."task_comments" from "authenticated";

revoke references on table "public"."task_dependencies" from "anon";

revoke trigger on table "public"."task_dependencies" from "anon";

revoke truncate on table "public"."task_dependencies" from "anon";

revoke references on table "public"."task_dependencies" from "authenticated";

revoke trigger on table "public"."task_dependencies" from "authenticated";

revoke truncate on table "public"."task_dependencies" from "authenticated";

revoke references on table "public"."task_history" from "anon";

revoke trigger on table "public"."task_history" from "anon";

revoke truncate on table "public"."task_history" from "anon";

revoke references on table "public"."task_history" from "authenticated";

revoke trigger on table "public"."task_history" from "authenticated";

revoke truncate on table "public"."task_history" from "authenticated";

revoke delete on table "public"."workflow_event" from "anon";

revoke insert on table "public"."workflow_event" from "anon";

revoke references on table "public"."workflow_event" from "anon";

revoke select on table "public"."workflow_event" from "anon";

revoke trigger on table "public"."workflow_event" from "anon";

revoke truncate on table "public"."workflow_event" from "anon";

revoke update on table "public"."workflow_event" from "anon";

revoke delete on table "public"."workflow_event" from "authenticated";

revoke insert on table "public"."workflow_event" from "authenticated";

revoke references on table "public"."workflow_event" from "authenticated";

revoke select on table "public"."workflow_event" from "authenticated";

revoke trigger on table "public"."workflow_event" from "authenticated";

revoke truncate on table "public"."workflow_event" from "authenticated";

revoke update on table "public"."workflow_event" from "authenticated";

revoke delete on table "public"."workflow_event" from "service_role";

revoke insert on table "public"."workflow_event" from "service_role";

revoke references on table "public"."workflow_event" from "service_role";

revoke select on table "public"."workflow_event" from "service_role";

revoke trigger on table "public"."workflow_event" from "service_role";

revoke truncate on table "public"."workflow_event" from "service_role";

revoke update on table "public"."workflow_event" from "service_role";

revoke references on table "public"."workspace" from "anon";

revoke trigger on table "public"."workspace" from "anon";

revoke truncate on table "public"."workspace" from "anon";

revoke references on table "public"."workspace" from "authenticated";

revoke trigger on table "public"."workspace" from "authenticated";

revoke truncate on table "public"."workspace" from "authenticated";

revoke references on table "public"."workspace_members" from "anon";

revoke trigger on table "public"."workspace_members" from "anon";

revoke truncate on table "public"."workspace_members" from "anon";

revoke references on table "public"."workspace_members" from "authenticated";

revoke trigger on table "public"."workspace_members" from "authenticated";

revoke truncate on table "public"."workspace_members" from "authenticated";

alter table "public"."workflow_event" drop constraint "workflow_event_project_id_fkey";

alter table "public"."workflow_event" drop constraint "workflow_event_task_id_fkey";

alter table "public"."workflow_event" drop constraint "workflow_event_user_id_fkey";

alter table "public"."workflow_event" drop constraint "workflow_event_pkey";

drop index if exists "public"."workflow_event_pkey";

drop table "public"."workflow_event";


  create table "public"."assignee_event" (
    "id" uuid not null default gen_random_uuid(),
    "task_id" uuid,
    "project_id" uuid,
    "user_id" uuid,
    "event_type" text not null,
    "from_value" text,
    "to_value" text,
    "created_at" timestamp with time zone default now(),
    "actor_id" uuid not null
      );


alter table "public"."assignee_event" enable row level security;

alter table "public"."app_user" alter column "email" drop not null;

alter table "public"."task" add column "updated_by" uuid not null;

alter table "public"."task" add column "version" integer not null default 1;

alter table "public"."task" alter column "updated_at" set default now();

alter table "public"."task" alter column "updated_at" set not null;

alter table "public"."task_history" add column "actor_id" uuid not null;

CREATE UNIQUE INDEX workflow_event_pkey ON public.assignee_event USING btree (id);

alter table "public"."assignee_event" add constraint "workflow_event_pkey" PRIMARY KEY using index "workflow_event_pkey";

alter table "public"."assignee_event" add constraint "assignee_event_actor_id_fkey" FOREIGN KEY (actor_id) REFERENCES public.app_user(id) not valid;

alter table "public"."assignee_event" validate constraint "assignee_event_actor_id_fkey";

alter table "public"."assignee_event" add constraint "workflow_event_project_id_fkey" FOREIGN KEY (project_id) REFERENCES public.project(id) not valid;

alter table "public"."assignee_event" validate constraint "workflow_event_project_id_fkey";

alter table "public"."assignee_event" add constraint "workflow_event_task_id_fkey" FOREIGN KEY (task_id) REFERENCES public.task(id) not valid;

alter table "public"."assignee_event" validate constraint "workflow_event_task_id_fkey";

alter table "public"."assignee_event" add constraint "workflow_event_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.app_user(id) not valid;

alter table "public"."assignee_event" validate constraint "workflow_event_user_id_fkey";

alter table "public"."task" add constraint "task_updated_by_fkey" FOREIGN KEY (updated_by) REFERENCES public.app_user(id) not valid;

alter table "public"."task" validate constraint "task_updated_by_fkey";

alter table "public"."task_history" add constraint "task_history_actor_id_fkey" FOREIGN KEY (actor_id) REFERENCES public.app_user(id) not valid;

alter table "public"."task_history" validate constraint "task_history_actor_id_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.create_task_dependency(p_blocking_task_id uuid, p_blocked_task_id uuid, p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
declare
  v_project_id uuid;
  v_blocking_project_id uuid;
  v_blocked_project_id uuid;
  v_dep task_dependencies;
begin

  -- Self dependency is never valid.
  if p_blocking_task_id = p_blocked_task_id then
    raise exception 'A task cannot depend on itself'
      using errcode = 'P0001';
  end if;

  -- Load both tasks.
  select project_id
  into v_blocking_project_id
  from task
  where id = p_blocking_task_id
    and is_deleted = false;

  select project_id
  into v_blocked_project_id
  from task
  where id = p_blocked_task_id
    and is_deleted = false;

  if v_blocking_project_id is null
     or v_blocked_project_id is null then
    raise exception 'Task not found'
      using errcode = 'P0002';
  end if;

  if v_blocking_project_id <> v_blocked_project_id then
    raise exception 'Tasks must belong to the same project'
      using errcode = 'P0003';
  end if;

  v_project_id := v_blocking_project_id;

  /*
   * Serialize dependency mutations for this project.
   * Only one dependency mutation for the project can pass this point
   * at a time.
   */
  perform 1
  from project
  where id = v_project_id
  for update;

  /*
   * If the blocked task can already reach the blocking task,
   * adding blocking -> blocked would create a cycle.
   *
   * Existing graph direction:
   * blocking_task -> blocked_task
   */
  if exists (
    with recursive reachable(task_id) as (

      select td.blocked_task_id
      from task_dependencies td
      where td.blocking_task_id = p_blocked_task_id

      union

      select td.blocked_task_id
      from task_dependencies td
      join reachable r
        on td.blocking_task_id = r.task_id
    )

    select 1
    from reachable
    where task_id = p_blocking_task_id
  ) then

    raise exception 'This dependency would create a circular loop'
      using errcode = 'P0004';

  end if;

  -- Prevent duplicate dependencies.
  begin

    insert into task_dependencies (
      blocking_task_id,
      blocked_task_id,
      created_at
    )
    values (
      p_blocking_task_id,
      p_blocked_task_id,
      now()
    )
    returning *
    into v_dep;

  exception
    when unique_violation then
      raise exception 'Dependency already exists'
        using errcode = 'P0005';
  end;

  return row_to_json(v_dep);

end;
$function$
;

CREATE OR REPLACE FUNCTION public.purge_expired_demo_users(p_max_age interval DEFAULT '7 days'::interval)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r record;
  v_count integer := 0;
begin
  for r in
    select u.id as user_id, w.id as workspace_id
    from auth.users u
    left join public.workspace w on w.owner_user_id = u.id
    where u.is_anonymous = true
      and u.created_at < now() - p_max_age
  loop
    begin
      if r.workspace_id is not null then
        perform public.purge_workspace_data(r.workspace_id);
        delete from public.workspace where id = r.workspace_id;   -- cascades workspace_members
      end if;
      delete from public.workspace_members where user_id = r.user_id;
      delete from public.app_user where id = r.user_id;
      delete from auth.users where id = r.user_id;
      v_count := v_count + 1;
    exception when others then
      -- one bad user must not stop the nightly run
      raise warning 'purge_expired_demo_users: skipped %: %', r.user_id, sqlerrm;
    end;
  end loop;
  return v_count;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.purge_workspace_data(p_workspace_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_project_ids uuid[];
  v_task_ids    uuid[];
begin
  select coalesce(array_agg(id), '{}') into v_project_ids
  from project where workspace_id = p_workspace_id;            -- includes soft-deleted

  select coalesce(array_agg(id), '{}') into v_task_ids
  from task where project_id = any(v_project_ids);              -- includes soft-deleted

  delete from task_dependencies
  where blocking_task_id = any(v_task_ids) or blocked_task_id = any(v_task_ids);

  delete from task_assignees where task_id = any(v_task_ids);   -- trigger adds assignee_removed events

  delete from assignee_event
  where task_id = any(v_task_ids) or project_id = any(v_project_ids);

  delete from cryptographic_audit_log
  where task_history_id in (select id from task_history where task_id = any(v_task_ids));

  delete from task_history where task_id = any(v_task_ids);

  delete from task where id = any(v_task_ids);                  -- trigger adds 'deleted' history rows

  delete from task_history where task_id = any(v_task_ids);     -- remove those rows

  delete from project_insights where project_id = any(v_project_ids);
  delete from section where project_id = any(v_project_ids);
  delete from project where id = any(v_project_ids);            -- cascades project_members
end;
$function$
;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  new_workspace_id uuid;
begin
  insert into app_user (id, name, email)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data->>'name'), ''),
      nullif(split_part(nullif(new.email, ''), '@', 1), ''),
      'Guest'
    ),
    nullif(new.email, '')
  )
  on conflict (id) do nothing;

  insert into workspace (name, owner_user_id)
  values ('My Workspace', new.id)
  returning id into new_workspace_id;

  insert into workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, new.id, 'admin')
  on conflict do nothing;

  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.log_task_assignee_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

  IF TG_OP = 'INSERT' THEN

    INSERT INTO assignee_event (
      task_id,
      project_id,
      user_id,
      actor_id,
      event_type,
      from_value,
      to_value
    )
    SELECT
      new.task_id,
      t.project_id,
      new.user_id,
      t.updated_by,
      'assignee_added',
      NULL,
      new.user_id::text
    FROM task t
    WHERE t.id = new.task_id;

    RETURN new;
  END IF;


  IF TG_OP = 'DELETE' THEN

    INSERT INTO assignee_event (
      task_id,
      project_id,
      user_id,
      actor_id,
      event_type,
      from_value,
      to_value
    )
    SELECT
      old.task_id,
      t.project_id,
      old.user_id,
      t.updated_by,
      'assignee_removed',
      old.user_id::text,
      NULL
    FROM task t
    WHERE t.id = old.task_id;

    RETURN old;
  END IF;


  RETURN NULL;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.log_task_history()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

  INSERT INTO task_history (
    task_id,
    user_id,
    actor_id,
    event_type,
    task_snapshot,
    created_at
  )
  VALUES (
    COALESCE(new.id, old.id),
    COALESCE(new.created_by, old.created_by),
    COALESCE(new.updated_by, old.updated_by),

    CASE
      WHEN TG_OP = 'INSERT' THEN 'created'

      WHEN TG_OP = 'DELETE' THEN 'deleted'

      WHEN TG_OP = 'UPDATE'
           AND new.is_deleted = true
           AND old.is_deleted = false
        THEN 'deleted'

      WHEN TG_OP = 'UPDATE'
        THEN 'updated'
    END,

    to_jsonb(COALESCE(new, old)),
    now()
  );

  RETURN COALESCE(new, old);
END;
$function$
;

grant delete on table "public"."assignee_event" to "anon";

grant insert on table "public"."assignee_event" to "anon";

grant references on table "public"."assignee_event" to "anon";

grant select on table "public"."assignee_event" to "anon";

grant trigger on table "public"."assignee_event" to "anon";

grant truncate on table "public"."assignee_event" to "anon";

grant update on table "public"."assignee_event" to "anon";

grant delete on table "public"."assignee_event" to "authenticated";

grant insert on table "public"."assignee_event" to "authenticated";

grant references on table "public"."assignee_event" to "authenticated";

grant select on table "public"."assignee_event" to "authenticated";

grant trigger on table "public"."assignee_event" to "authenticated";

grant truncate on table "public"."assignee_event" to "authenticated";

grant update on table "public"."assignee_event" to "authenticated";

grant delete on table "public"."assignee_event" to "service_role";

grant insert on table "public"."assignee_event" to "service_role";

grant references on table "public"."assignee_event" to "service_role";

grant select on table "public"."assignee_event" to "service_role";

grant trigger on table "public"."assignee_event" to "service_role";

grant truncate on table "public"."assignee_event" to "service_role";

grant update on table "public"."assignee_event" to "service_role";

CREATE TRIGGER enforce_versioning_status_transition BEFORE UPDATE OF versioning_status ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_versioning_status_transition();

CREATE TRIGGER protect_active_lifecycle_states BEFORE DELETE ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_active_lifecycle_states();

CREATE TRIGGER protect_bucket_control_insert BEFORE INSERT ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns('service_role');

CREATE TRIGGER protect_bucket_control_update BEFORE UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns();

CREATE TRIGGER protect_bucket_control_update_role AFTER UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_lifecycle_service_role('service_role');

CREATE TRIGGER wake_lifecycle_on_policy_write AFTER INSERT OR UPDATE OF lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.wake_lifecycle_state();

CREATE TRIGGER wake_lifecycle_on_versioning_enable AFTER UPDATE OF versioning_status ON storage.buckets FOR EACH ROW WHEN ((new.lifecycle_configuration IS NOT NULL)) EXECUTE FUNCTION storage.wake_lifecycle_state();



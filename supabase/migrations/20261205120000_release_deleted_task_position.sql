-- A soft-deleted Task kept its position, and task_section_position_unique
-- covers deleted rows too. Closing the gap (compact_task_positions) then moved
-- the next sibling onto the deleted Task's position, and a Task appended after
-- deleting the last one reused it, so both failed the constraint. A deleted
-- Task now gives up its position; NULLs never collide in a unique index.
-- Safe to re-run.
create or replace function public.release_task_position()
 returns trigger
 language plpgsql
as $function$
begin
  new.position := null;
  return new;
end;
$function$;

drop trigger if exists release_task_position_trigger on public.task;
create trigger release_task_position_trigger
  before update of is_deleted on public.task
  for each row
  when (old.is_deleted = false and new.is_deleted = true)
  execute function public.release_task_position();

-- release_task_position_trigger runs before this AFTER trigger, so a soft
-- delete's snapshot would record a NULL position. Record the position the
-- Task held instead. Otherwise unchanged from 20261204124242_remote_schema.sql.
create or replace function public.log_task_history()
 returns trigger
 language plpgsql
as $function$
declare
  soft_deleted boolean :=
    TG_OP = 'UPDATE' and new.is_deleted = true and old.is_deleted = false;
begin

  insert into task_history (
    task_id,
    user_id,
    actor_id,
    event_type,
    task_snapshot,
    created_at
  )
  values (
    coalesce(new.id, old.id),
    coalesce(new.created_by, old.created_by),
    coalesce(new.updated_by, old.updated_by),

    case
      when TG_OP = 'INSERT' then 'created'
      when TG_OP = 'DELETE' then 'deleted'
      when soft_deleted then 'deleted'
      when TG_OP = 'UPDATE' then 'updated'
    end,

    case
      when soft_deleted
        then to_jsonb(new) || jsonb_build_object('position', old.position)
      else to_jsonb(coalesce(new, old))
    end,
    now()
  );

  return coalesce(new, old);
end;
$function$;

-- Release the positions of Tasks deleted before this migration. This only
-- repairs storage, so keep it out of Task History.
alter table public.task disable trigger task_history_trigger;
update public.task set position = null where is_deleted = true and position is not null;
alter table public.task enable trigger task_history_trigger;

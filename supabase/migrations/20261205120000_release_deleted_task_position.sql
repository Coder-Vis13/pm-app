-- A soft-deleted Task kept its position, and task_section_position_unique
-- covers deleted rows too. Closing the gap (compact_task_positions) then moved
-- the next sibling onto the deleted Task's position, and a Task appended after
-- deleting the last one reused it, so both failed the constraint. A deleted
-- Task now gives up its position; NULLs never collide in a unique index.
create or replace function public.release_task_position()
 returns trigger
 language plpgsql
as $function$
begin
  new.position := null;
  return new;
end;
$function$;

create trigger release_task_position_trigger
  before update of is_deleted on public.task
  for each row
  when (old.is_deleted = false and new.is_deleted = true)
  execute function public.release_task_position();

update public.task set position = null where is_deleted = true;

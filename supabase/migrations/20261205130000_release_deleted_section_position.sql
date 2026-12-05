-- A soft-deleted Section kept its position, and section_project_position_unique
-- covers deleted rows too. Closing the gap (compact_section_positions) then
-- moved the next sibling onto the deleted Section's position, and a Section
-- added after deleting the last one reused it, so both failed the constraint.
-- A deleted Section now gives up its position; NULLs never collide in a unique
-- index. Safe to re-run.
alter table public.section alter column position drop not null;

create or replace function public.release_section_position()
 returns trigger
 language plpgsql
as $function$
begin
  new.position := null;
  return new;
end;
$function$;

drop trigger if exists release_section_position_trigger on public.section;
create trigger release_section_position_trigger
  before update of is_deleted on public.section
  for each row
  when (old.is_deleted = false and new.is_deleted = true)
  execute function public.release_section_position();

-- Release the positions of Sections deleted before this migration. Section has
-- no history trigger, and its is_deleted triggers don't fire on rows that are
-- already deleted.
update public.section set position = null where is_deleted = true and position is not null;

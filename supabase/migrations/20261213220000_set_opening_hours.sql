-- Phase 5: save the whole week of opening hours atomically (RN-03).

-- Replaces the whole week of opening hours in one transaction (RN-03).
--    p_ranges: [{"weekday": 1, "open_time": "08:00", "close_time": "12:30"}, ...]
create or replace function public.set_opening_hours(p_ranges jsonb)
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  n integer;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede cambiar los horarios';
  end if;
  if jsonb_typeof(p_ranges) <> 'array' then
    raise exception 'Formato de horarios inválido';
  end if;

  delete from public.opening_hours where true;
  begin
    insert into public.opening_hours (weekday, open_time, close_time)
    select (r ->> 'weekday')::smallint, (r ->> 'open_time')::time, (r ->> 'close_time')::time
      from jsonb_array_elements(p_ranges) r;
  exception
    when exclusion_violation then
      raise exception 'Hay franjas que se superponen en un mismo día';
    when check_violation then
      raise exception 'Cada franja debe empezar y terminar en punto o y media, y cerrar después de abrir';
  end;
  n := jsonb_array_length(p_ranges);
  return n;
end $$;

revoke execute on function public.set_opening_hours(jsonb) from public, anon;
grant execute on function public.set_opening_hours(jsonb) to authenticated;

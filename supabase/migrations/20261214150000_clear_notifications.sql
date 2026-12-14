-- Lets a user clear their own notification history from the bell (RF-17).
-- Users have no DELETE policy on notifications, so this runs as definer and
-- only ever touches rows of auth.uid().
create or replace function public.clear_notifications()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  delete from public.notifications where user_id = auth.uid();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.clear_notifications() from public, anon;
grant execute on function public.clear_notifications() to authenticated;

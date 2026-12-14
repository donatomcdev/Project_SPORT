-- Reminder lead time in minutes instead of hours, so it can be e.g. 30 min.
-- The column is renamed and its value converted (1 h -> 60 min).
alter table public.settings drop constraint settings_reminder_hours_before_check;
alter table public.settings rename column reminder_hours_before to reminder_minutes_before;
update public.settings set reminder_minutes_before = reminder_minutes_before * 60;
alter table public.settings alter column reminder_minutes_before set default 60;
alter table public.settings add constraint settings_reminder_minutes_before_check
  check (reminder_minutes_before between 0 and 4320);

-- "30 minutos", "1 hora", "1 h 30 min", "2 horas".
create or replace function public.fmt_lead_time(p_minutes integer)
returns text
language sql
immutable
set search_path to ''
as $$
  select case
    when p_minutes < 60 then p_minutes || ' minutos'
    when p_minutes % 60 <> 0 then (p_minutes / 60) || ' h ' || (p_minutes % 60) || ' min'
    when p_minutes = 60 then '1 hora'
    else (p_minutes / 60) || ' horas'
  end
$$;

create or replace function public.send_booking_reminders()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  r      record;
  n      integer := 0;
  v_min  integer;
  v_when text;
begin
  select s.reminder_minutes_before into v_min from public.settings s where s.id = 1;
  if coalesce(v_min, 0) <= 0 then
    return 0;
  end if;
  v_when := public.fmt_lead_time(v_min);

  for r in
    update public.bookings b
       set reminder_sent_at = now()
     where b.status = 'confirmed'
       and b.reminder_sent_at is null
       and b.starts_at > now()
       and b.starts_at <= now() + make_interval(mins => v_min)
    returning b.id, b.customer_id, b.guest_name, b.starts_at
  loop
    n := n + 1;
    if r.customer_id is not null then
      perform public.notify_user(r.customer_id, 'booking_reminder', 'Recordatorio de tu partido',
        'Tu turno es el ' || public.fmt_local(r.starts_at) || '. ¡Te esperamos!', r.id);
    end if;
    perform public.notify_staff('booking_reminder', 'Reserva en ' || v_when,
      coalesce(
        (select nullif(p.full_name, '') from public.profiles p where p.id = r.customer_id),
        nullif(r.guest_name, ''),
        'Un cliente'
      ) || ' juega el ' || public.fmt_local(r.starts_at), r.id);
  end loop;
  return n;
end $$;

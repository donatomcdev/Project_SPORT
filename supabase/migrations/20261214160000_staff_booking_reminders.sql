-- Booking reminders for the customer AND the staff (RF-18, RF-19).
-- Before: only bookings with a registered customer got a reminder, 2 h before.
-- Now: every confirmed booking (also manual bookings for guests) sends
--   - the customer (if registered): "Recordatorio de tu partido"
--   - the staff (admin + employees): "Reserva en 1 hora", with the name.
-- The lead time is still settings.reminder_hours_before (Configuración ·
-- Parámetros); Drakho asked for 1 hour, so it is set to 1 here.
create or replace function public.send_booking_reminders()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  r      record;
  n      integer := 0;
  v_h    integer;
  v_when text;
begin
  select s.reminder_hours_before into v_h from public.settings s where s.id = 1;
  if coalesce(v_h, 0) <= 0 then
    return 0;
  end if;
  v_when := case when v_h = 1 then '1 hora' else v_h || ' horas' end;

  for r in
    update public.bookings b
       set reminder_sent_at = now()
     where b.status = 'confirmed'
       and b.reminder_sent_at is null
       and b.starts_at > now()
       and b.starts_at <= now() + make_interval(hours => v_h)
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

update public.settings set reminder_hours_before = 1 where id = 1;

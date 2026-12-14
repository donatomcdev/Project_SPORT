-- Weekly payment QR: a new QR is uploaded every Sunday and lasts one week.
-- Track when it was last changed and remind the administrators on Sundays.

alter table public.settings
  add column payment_qr_updated_at timestamptz;

update public.settings
   set payment_qr_updated_at = now()
 where payment_qr_path is not null;

-- Stamp the date whenever the QR image changes.
create or replace function public.stamp_payment_qr_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.payment_qr_path is distinct from old.payment_qr_path then
    new.payment_qr_updated_at := case when new.payment_qr_path is null then null else now() end;
  end if;
  return new;
end;
$$;

create trigger settings_stamp_payment_qr
  before update of payment_qr_path on public.settings
  for each row execute function public.stamp_payment_qr_update();

-- Sunday reminder for every administrator, skipped if the QR was already
-- changed today (La Paz time).
create or replace function public.remind_payment_qr()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated timestamptz;
  v_today_start timestamptz := (date_trunc('day', now() at time zone 'America/La_Paz')) at time zone 'America/La_Paz';
begin
  select payment_qr_updated_at into v_updated from public.settings where id = 1;
  if v_updated is not null and v_updated >= v_today_start then
    return;
  end if;

  insert into public.notifications (user_id, type, title, body)
  select id, 'qr_reminder', 'Actualiza el QR de pago',
         'Hoy es domingo: sube el QR de esta semana en Configuración para que los clientes puedan pagar.'
    from public.profiles
   where role = 'admin';
end;
$$;

revoke execute on function public.remind_payment_qr() from public, anon, authenticated;

-- Sundays 08:00 and 18:00 La Paz (12:00 and 22:00 UTC).
select cron.schedule('remind-payment-qr', '0 12,22 * * 0', 'select public.remind_payment_qr()');

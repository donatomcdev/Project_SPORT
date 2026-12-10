-- =====================================================================
-- Migración inicial – Web App de Reservas · Cancha de Futsal
-- Motor: Supabase (PostgreSQL 15+)
-- Zona horaria del negocio: America/La_Paz (UTC-4) · Moneda: Bs
--
-- Contenido:
--   1. Extensiones y tipos
--   2. Tablas
--   3. Funciones auxiliares y triggers
--   4. Lógica de negocio (RPC)  ← TODA regla de negocio vive aquí
--   5. Reportes
--   6. Tareas programadas (pg_cron)
--   7. Seguridad: RLS, Storage, permisos de funciones
--   8. Realtime y datos iniciales
--
-- Regla de oro: el frontend NUNCA inserta ni modifica reservas directamente.
-- Siempre llama a las funciones RPC (supabase.rpc('create_booking', ...)).
-- =====================================================================


-- =====================================================================
-- 1. EXTENSIONES Y TIPOS
-- =====================================================================
-- (La restricción anti doble reserva usa el índice GiST nativo de rangos; no requiere btree_gist.)
create extension if not exists pg_cron with schema pg_catalog;  -- tareas programadas (expiración, recordatorios, reservas fijas)

create type public.user_role      as enum ('admin', 'employee', 'customer');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled');
create type public.booking_source as enum ('online', 'manual', 'recurring');
create type public.cancel_reason  as enum ('customer', 'staff', 'expired', 'invalid_receipt');
create type public.receipt_review as enum ('not_uploaded', 'pending_review', 'approved', 'rejected');


-- =====================================================================
-- 2. TABLAS
-- =====================================================================

-- Perfil de cada usuario (1:1 con auth.users). Se crea automáticamente al registrarse.
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null default '',
  phone          text,                                   -- celular, obligatorio para reservar
  role           public.user_role not null default 'customer',
  no_show_count  integer not null default 0 check (no_show_count >= 0),
  is_blocked     boolean not null default false,         -- bloqueado por inasistencias
  blocked_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Configuración general (una sola fila, id = 1). Editable desde el panel admin.
create table public.settings (
  id                       smallint primary key default 1 check (id = 1),
  court_name               text not null default 'Cancha de Futsal',
  address                  text,
  latitude                 numeric(9, 6),
  longitude                numeric(9, 6),
  whatsapp_phone           text,                         -- formato internacional sin '+', ej. 59170000000
  rules_text               text,                         -- reglas de la cancha (markdown simple)
  payment_qr_path          text,                         -- imagen del QR de pago en el bucket 'public-assets'
  bank_details             text,                         -- datos para transferencia
  photos                   text[] not null default '{}', -- rutas de fotos en 'public-assets'
  timezone                 text not null default 'America/La_Paz',
  slot_minutes             integer not null default 30 check (slot_minutes = 30),
  min_booking_minutes      integer not null default 60 check (min_booking_minutes >= 30 and min_booking_minutes % 30 = 0),
  max_advance_days         integer not null default 30 check (max_advance_days between 1 and 365),
  deposit_percent          numeric(5, 2) not null default 20 check (deposit_percent between 0 and 100),
  pending_expiry_minutes   integer not null default 10 check (pending_expiry_minutes between 1 and 1440),
  free_cancel_hours        integer not null default 12 check (free_cancel_hours >= 0),
  no_show_block_threshold  integer not null default 3 check (no_show_block_threshold >= 1),
  reminder_hours_before    integer not null default 2 check (reminder_hours_before >= 0),
  day_rate_per_hour        numeric(10, 2) not null default 0 check (day_rate_per_hour >= 0),
  night_rate_per_hour      numeric(10, 2) not null default 0 check (night_rate_per_hour >= 0),
  night_starts_at          time not null default '18:00',
  updated_at               timestamptz not null default now()
);

-- Horario de atención por día de la semana. weekday: 0 = domingo … 6 = sábado (igual que extract(dow)).
create table public.opening_hours (
  weekday     smallint primary key check (weekday between 0 and 6),
  is_open     boolean not null default true,
  open_time   time not null default '08:00',
  close_time  time not null default '23:00',             -- '24:00' = medianoche
  check (close_time > open_time),
  check (extract(minute from open_time) in (0, 30) and extract(minute from close_time) in (0, 30))
);

-- Bloqueos: feriados, mantenimiento, eventos. Pueden ser días completos o franjas parciales.
create table public.blocked_periods (
  id          uuid primary key default gen_random_uuid(),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index blocked_periods_range_idx on public.blocked_periods using gist (tstzrange(starts_at, ends_at, '[)'));

-- Promociones: reemplazan la tarifa diurna/nocturna en los bloques donde aplican.
-- Si varias aplican al mismo bloque, gana la más barata.
create table public.promotions (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  description     text,
  price_per_hour  numeric(10, 2) not null check (price_per_hour >= 0),
  valid_from      date not null,
  valid_until     date,                                  -- null = sin fecha de fin
  weekdays        smallint[],                            -- null = todos los días; ej. '{1,2,3}' = lun a mié
  start_time      time,                                  -- null = todo el día
  end_time        time,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  check (valid_until is null or valid_until >= valid_from),
  check ((start_time is null) = (end_time is null)),
  check (start_time is null or end_time > start_time)
);

-- Reservas fijas semanales (ej. "Equipo Los Tigres, todos los martes 20:00–21:00").
-- Un job diario genera las reservas concretas hasta max_advance_days hacia adelante.
create table public.recurring_bookings (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid references public.profiles (id) on delete set null,
  guest_name   text,
  guest_phone  text,
  weekday      smallint not null check (weekday between 0 and 6),
  start_time   time not null,
  end_time     time not null,
  valid_from   date not null default current_date,
  valid_until  date,
  is_active    boolean not null default true,
  notes        text,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  check (end_time > start_time),
  check (customer_id is not null or guest_name is not null),
  check (valid_until is null or valid_until >= valid_from)
);

-- Reservas. Estados visibles: pending → confirmed → cancelled. "No asistió" es una marca aparte (no_show).
create table public.bookings (
  id                    uuid primary key default gen_random_uuid(),
  code                  text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  customer_id           uuid references public.profiles (id) on delete set null,
  guest_name            text,                            -- reservas manuales de clientes sin cuenta
  guest_phone           text,
  starts_at             timestamptz not null,
  ends_at               timestamptz not null,
  period                tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  status                public.booking_status not null default 'pending',
  source                public.booking_source not null default 'online',
  -- dinero (snapshot al momento de reservar; cambiar tarifas no altera reservas existentes)
  total_price           numeric(10, 2) not null check (total_price >= 0),
  deposit_amount        numeric(10, 2) not null default 0 check (deposit_amount >= 0),
  promotion_id          uuid references public.promotions (id) on delete set null,
  amount_paid           numeric(10, 2) not null default 0 check (amount_paid >= 0),  -- todo lo cobrado (adelanto validado + saldo)
  refund_due            numeric(10, 2) not null default 0 check (refund_due >= 0),   -- a devolver al cliente
  refunded_amount       numeric(10, 2) not null default 0 check (refunded_amount >= 0),
  -- adelanto / comprobante
  expires_at            timestamptz,                     -- solo para 'pending': se libera si no sube comprobante
  receipt_path          text,                            -- ruta en bucket privado 'receipts'
  receipt_uploaded_at   timestamptz,
  receipt_review        public.receipt_review not null default 'not_uploaded',
  reviewed_by           uuid references public.profiles (id) on delete set null,
  reviewed_at           timestamptz,
  review_note           text,
  -- cancelación
  cancelled_at          timestamptz,
  cancelled_by          uuid references public.profiles (id) on delete set null,
  cancel_reason         public.cancel_reason,
  cancel_note           text,
  deposit_retained      boolean not null default false,  -- cancelación tardía: se retiene el adelanto
  -- operación
  no_show               boolean not null default false,
  reminder_sent_at      timestamptz,
  recurring_booking_id  uuid references public.recurring_bookings (id) on delete set null,
  notes                 text,
  created_by            uuid references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint bookings_time_order    check (ends_at > starts_at),
  constraint bookings_slot_aligned  check (mod(extract(epoch from starts_at)::bigint, 1800) = 0
                                       and mod(extract(epoch from ends_at)::bigint, 1800) = 0),
  constraint bookings_who           check (customer_id is not null or guest_name is not null),
  constraint bookings_cancel_fields check ((status = 'cancelled') = (cancelled_at is not null)),
  -- ANTI DOBLE RESERVA: dos reservas activas no pueden solaparse, garantizado por la BD.
  constraint bookings_no_overlap    exclude using gist (period with &&) where (status <> 'cancelled')
);
create index bookings_customer_idx      on public.bookings (customer_id, starts_at desc);
create index bookings_starts_idx        on public.bookings (starts_at);
create index bookings_pending_exp_idx   on public.bookings (expires_at) where status = 'pending';
create index bookings_review_idx        on public.bookings (receipt_review) where receipt_review = 'pending_review';
create unique index bookings_recurring_uq on public.bookings (recurring_booking_id, starts_at) where recurring_booking_id is not null;

-- Notificaciones dentro de la app (campanita). Se reciben en vivo con Supabase Realtime.
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null,        -- booking_created, receipt_uploaded, payment_approved, payment_rejected,
                                    -- booking_cancelled, booking_expired, booking_reminder, account_blocked, ...
  title       text not null,
  body        text,
  booking_id  uuid references public.bookings (id) on delete cascade,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- Bitácora de auditoría de cada reserva (quién hizo qué y cuándo).
create table public.booking_events (
  id          bigint generated always as identity primary key,
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  event       text not null,        -- created, receipt_uploaded, receipt_approved, receipt_rejected, cancelled,
                                    -- expired, payment_registered, refunded, no_show, no_show_reverted
  actor_id    uuid references public.profiles (id) on delete set null,
  data        jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index booking_events_booking_idx on public.booking_events (booking_id, created_at);


-- =====================================================================
-- 3. FUNCIONES AUXILIARES Y TRIGGERS
-- =====================================================================

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role in ('admin', 'employee') from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role = 'admin' from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger settings_updated_at before update on public.settings for each row execute function public.set_updated_at();
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

-- Crea el perfil al registrarse (email o Google). Google envía 'full_name' / 'name' en los metadatos.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Impide que un usuario normal cambie su rol, su bloqueo o su contador de inasistencias.
-- (Dentro de funciones SECURITY DEFINER current_user es el dueño, así que las RPC sí pueden.)
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_blocked is distinct from old.is_blocked
       or new.blocked_at is distinct from old.blocked_at
       or new.no_show_count is distinct from old.no_show_count then
      raise exception 'No tienes permiso para modificar estos campos';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_protect_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.fmt_local(p_ts timestamptz)
returns text language sql stable set search_path = '' as $$
  select to_char(p_ts at time zone (select s.timezone from public.settings s where s.id = 1), 'DD/MM/YYYY HH24:MI')
$$;

create or replace function public.notify_user(p_user uuid, p_type text, p_title text, p_body text, p_booking uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, booking_id)
  select p_user, p_type, p_title, p_body, p_booking
  where p_user is not null
$$;

create or replace function public.notify_staff(p_type text, p_title text, p_body text, p_booking uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, booking_id)
  select p.id, p_type, p_title, p_body, p_booking
  from public.profiles p
  where p.role in ('admin', 'employee')
$$;

create or replace function public.log_booking_event(p_booking uuid, p_event text, p_data jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.booking_events (booking_id, event, actor_id, data)
  values (p_booking, p_event, auth.uid(), coalesce(p_data, '{}'))
$$;


-- =====================================================================
-- 4. LÓGICA DE NEGOCIO (RPC)
-- =====================================================================

-- Precio por hora de un bloque de 30 min: promoción vigente (la más barata) o tarifa diurna/nocturna.
create or replace function public.slot_price(p_slot_start timestamptz)
returns table (price_per_hour numeric, promotion_id uuid, is_night boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  s        public.settings;
  v_local  timestamp;
  v_time   time;
  v_date   date;
  v_dow    integer;
  v_price  numeric;
  v_promo  uuid;
begin
  select * into s from public.settings where id = 1;
  v_local := p_slot_start at time zone s.timezone;
  v_time  := v_local::time;
  v_date  := v_local::date;
  v_dow   := extract(dow from v_local)::integer;

  select p.price_per_hour, p.id into v_price, v_promo
  from public.promotions p
  where p.is_active
    and v_date >= p.valid_from
    and (p.valid_until is null or v_date <= p.valid_until)
    and (p.weekdays is null or v_dow = any (p.weekdays))
    and (p.start_time is null or (v_time >= p.start_time and v_time < p.end_time))
  order by p.price_per_hour asc
  limit 1;

  is_night := v_time >= s.night_starts_at;
  promotion_id := v_promo;
  price_per_hour := coalesce(v_price, case when is_night then s.night_rate_per_hour else s.day_rate_per_hour end);
  return next;
end $$;

-- Precio total y adelanto de una reserva (suma de bloques de 30 min).
create or replace function public.calculate_booking_price(p_starts timestamptz, p_ends timestamptz)
returns table (total numeric, deposit numeric, promotion_id uuid)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_pct    numeric;
  v_total  numeric;
  v_promo  uuid;
begin
  select s.deposit_percent into v_pct from public.settings s where s.id = 1;

  select round(coalesce(sum(sp.price_per_hour / 2), 0), 2),
         (array_agg(sp.promotion_id) filter (where sp.promotion_id is not null))[1]
    into v_total, v_promo
  from generate_series(p_starts, p_ends - interval '30 minutes', interval '30 minutes') as g (slot)
  cross join lateral public.slot_price(g.slot) as sp;

  total := v_total;
  deposit := round(v_total * v_pct / 100, 2);
  promotion_id := v_promo;
  return next;
end $$;

-- Valida que un rango se pueda reservar (alineación, duración, horario, bloqueos, anticipación).
create or replace function public.assert_bookable(p_starts timestamptz, p_ends timestamptz, p_enforce_advance boolean default true)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  s              public.settings;
  oh             public.opening_hours;
  v_local_start  timestamp;
  v_local_end    timestamp;
  v_date         date;
begin
  select * into s from public.settings where id = 1;

  if p_starts is null or p_ends is null or p_ends <= p_starts then
    raise exception 'Rango horario inválido';
  end if;
  if mod(extract(epoch from p_starts)::bigint, 1800) <> 0 or mod(extract(epoch from p_ends)::bigint, 1800) <> 0 then
    raise exception 'Las reservas deben empezar y terminar en bloques de 30 minutos';
  end if;
  if p_ends - p_starts < make_interval(mins => s.min_booking_minutes) then
    raise exception 'La reserva mínima es de % minutos', s.min_booking_minutes;
  end if;
  if p_starts <= now() then
    raise exception 'No se puede reservar un horario que ya pasó';
  end if;

  v_local_start := p_starts at time zone s.timezone;
  v_local_end   := p_ends at time zone s.timezone;
  v_date        := v_local_start::date;

  if p_enforce_advance and v_date > (now() at time zone s.timezone)::date + s.max_advance_days then
    raise exception 'Solo se puede reservar con hasta % días de anticipación', s.max_advance_days;
  end if;

  select * into oh from public.opening_hours where weekday = extract(dow from v_local_start)::integer;
  if not found or not oh.is_open then
    raise exception 'La cancha está cerrada ese día';
  end if;
  if v_local_start < v_date + oh.open_time or v_local_end > v_date + oh.close_time then
    raise exception 'Fuera del horario de atención (% a %)', to_char(oh.open_time, 'HH24:MI'), to_char(oh.close_time, 'HH24:MI');
  end if;

  if exists (
    select 1 from public.blocked_periods b
    where tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts, p_ends, '[)')
  ) then
    raise exception 'Ese horario está bloqueado por la administración';
  end if;
end $$;

-- Libera las reservas pendientes cuyo plazo para subir comprobante venció. Lo ejecuta pg_cron cada minuto
-- y también create_booking antes de insertar (así el horario se libera al instante).
create or replace function public.expire_pending_bookings()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r  record;
  n  integer := 0;
begin
  for r in
    update public.bookings
       set status = 'cancelled', cancel_reason = 'expired', cancelled_at = now(), expires_at = null
     where status = 'pending' and expires_at is not null and expires_at <= now()
    returning id, customer_id, starts_at
  loop
    n := n + 1;
    perform public.log_booking_event(r.id, 'expired');
    perform public.notify_user(r.customer_id, 'booking_expired', 'Reserva liberada',
      'Tu reserva del ' || public.fmt_local(r.starts_at) || ' se liberó porque no se subió el comprobante a tiempo.', r.id);
  end loop;
  return n;
end $$;

-- CLIENTE: crea una reserva online. Si hay adelanto (>0) queda 'pending' con plazo de expiración.
create or replace function public.create_booking(p_starts timestamptz, p_ends timestamptz)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  s        public.settings;
  p        public.profiles;
  v_price  record;
  b        public.bookings;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para reservar';
  end if;
  select * into p from public.profiles where id = auth.uid();
  if p.is_blocked then
    raise exception 'Tu cuenta está bloqueada por inasistencias. Comunícate con la administración.';
  end if;
  if coalesce(trim(p.phone), '') = '' then
    raise exception 'Completa tu número de celular en tu perfil antes de reservar';
  end if;

  select * into s from public.settings where id = 1;
  perform public.assert_bookable(p_starts, p_ends, true);
  perform public.expire_pending_bookings();
  select * into v_price from public.calculate_booking_price(p_starts, p_ends);

  begin
    insert into public.bookings (customer_id, starts_at, ends_at, status, source, total_price, deposit_amount,
                                 promotion_id, expires_at, created_by)
    values (p.id, p_starts, p_ends,
            case when v_price.deposit > 0 then 'pending' else 'confirmed' end::public.booking_status,
            'online', v_price.total, v_price.deposit, v_price.promotion_id,
            case when v_price.deposit > 0 then now() + make_interval(mins => s.pending_expiry_minutes) end,
            p.id)
    returning * into b;
  exception when exclusion_violation then
    raise exception 'Ese horario ya fue reservado por otra persona. Por favor elige otro.';
  end;

  perform public.log_booking_event(b.id, 'created', jsonb_build_object('source', 'online', 'total', b.total_price));
  perform public.notify_staff('booking_created', 'Nueva reserva',
    coalesce(nullif(p.full_name, ''), 'Un cliente') || ' reservó el ' || public.fmt_local(b.starts_at), b.id);
  return b;
end $$;

-- PERSONAL: crea una reserva manual (llamadas, WhatsApp, clientes sin cuenta). Queda confirmada.
create or replace function public.create_manual_booking(
  p_starts        timestamptz,
  p_ends          timestamptz,
  p_customer_id   uuid default null,
  p_guest_name    text default null,
  p_guest_phone   text default null,
  p_deposit_paid  boolean default false,
  p_notes         text default null
)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  v_price  record;
  b        public.bookings;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede crear reservas manuales';
  end if;
  if p_customer_id is null and coalesce(trim(p_guest_name), '') = '' then
    raise exception 'Indica un cliente registrado o el nombre del cliente';
  end if;

  perform public.assert_bookable(p_starts, p_ends, false);
  perform public.expire_pending_bookings();
  select * into v_price from public.calculate_booking_price(p_starts, p_ends);

  begin
    insert into public.bookings (customer_id, guest_name, guest_phone, starts_at, ends_at, status, source,
                                 total_price, deposit_amount, promotion_id, amount_paid, receipt_review,
                                 notes, created_by)
    values (p_customer_id, nullif(trim(p_guest_name), ''), p_guest_phone, p_starts, p_ends, 'confirmed', 'manual',
            v_price.total, v_price.deposit, v_price.promotion_id,
            case when p_deposit_paid then v_price.deposit else 0 end,
            case when p_deposit_paid then 'approved' else 'not_uploaded' end::public.receipt_review,
            p_notes, auth.uid())
    returning * into b;
  exception when exclusion_violation then
    raise exception 'Ese horario ya está ocupado';
  end;

  perform public.log_booking_event(b.id, 'created', jsonb_build_object('source', 'manual', 'deposit_paid', p_deposit_paid));
  perform public.notify_user(b.customer_id, 'booking_confirmed', 'Reserva registrada',
    'La administración registró tu reserva para el ' || public.fmt_local(b.starts_at) || '.', b.id);
  return b;
end $$;

-- CLIENTE: registra el comprobante ya subido a Storage (bucket 'receipts', carpeta = su user id).
-- Regla acordada: la reserva se CONFIRMA al subir el comprobante; el personal lo revisa después.
create or replace function public.submit_receipt(p_booking_id uuid, p_receipt_path text)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  b  public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.customer_id is distinct from auth.uid() then
    raise exception 'Reserva no encontrada';
  end if;
  if b.status <> 'pending' then
    raise exception 'Esta reserva ya no admite comprobante';
  end if;
  if b.expires_at is not null and b.expires_at <= now() then
    raise exception 'El tiempo para subir el comprobante venció y el horario fue liberado';
  end if;
  if p_receipt_path is null or split_part(p_receipt_path, '/', 1) <> auth.uid()::text then
    raise exception 'Ruta de comprobante inválida';
  end if;

  update public.bookings
     set receipt_path = p_receipt_path, receipt_uploaded_at = now(), receipt_review = 'pending_review',
         status = 'confirmed', expires_at = null
   where id = b.id
  returning * into b;

  perform public.log_booking_event(b.id, 'receipt_uploaded', jsonb_build_object('path', p_receipt_path));
  perform public.notify_staff('receipt_uploaded', 'Nuevo comprobante por validar',
    'Reserva ' || b.code || ' del ' || public.fmt_local(b.starts_at) || ' · adelanto Bs ' || b.deposit_amount, b.id);
  perform public.notify_user(b.customer_id, 'booking_confirmed', 'Reserva confirmada',
    'Tu reserva del ' || public.fmt_local(b.starts_at) || ' quedó confirmada. Revisaremos tu comprobante.', b.id);
  return b;
end $$;

-- PERSONAL: aprueba o rechaza el comprobante. Rechazar anula la reserva y libera el horario.
create or replace function public.review_receipt(p_booking_id uuid, p_approve boolean, p_note text default null)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  b  public.bookings;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede revisar comprobantes';
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Reserva no encontrada';
  end if;
  if b.receipt_review <> 'pending_review' then
    raise exception 'Este comprobante ya fue revisado';
  end if;

  if p_approve then
    update public.bookings
       set receipt_review = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note,
           amount_paid = amount_paid + deposit_amount,
           -- si el cliente ya canceló a tiempo, el adelanto validado se debe devolver
           refund_due = case when status = 'cancelled' and not deposit_retained
                             then refund_due + deposit_amount else refund_due end
     where id = b.id
    returning * into b;
    perform public.log_booking_event(b.id, 'receipt_approved');
    perform public.notify_user(b.customer_id, 'payment_approved', 'Pago validado',
      'Validamos tu adelanto de Bs ' || b.deposit_amount || ' para el ' || public.fmt_local(b.starts_at) || '.', b.id);
  else
    update public.bookings
       set receipt_review = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note,
           status = 'cancelled',
           cancelled_at = coalesce(cancelled_at, now()),
           cancelled_by = coalesce(cancelled_by, auth.uid()),
           cancel_reason = coalesce(cancel_reason, 'invalid_receipt'),
           deposit_retained = false
     where id = b.id
    returning * into b;
    perform public.log_booking_event(b.id, 'receipt_rejected', jsonb_build_object('note', p_note));
    perform public.notify_user(b.customer_id, 'payment_rejected', 'Comprobante rechazado',
      'Tu reserva del ' || public.fmt_local(b.starts_at) || ' fue anulada.'
      || coalesce(' Motivo: ' || p_note, ''), b.id);
  end if;
  return b;
end $$;

-- CLIENTE o PERSONAL: cancela una reserva.
--  · Cliente cancela con ≥ free_cancel_hours de anticipación → sin penalidad (se devuelve el adelanto).
--  · Cliente cancela tarde → se retiene el adelanto (deposit_retained = true).
--  · El personal puede decidir explícitamente si retiene o no (p_retain_deposit).
create or replace function public.cancel_booking(p_booking_id uuid, p_note text default null, p_retain_deposit boolean default null)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  s          public.settings;
  b          public.bookings;
  v_staff    boolean := public.is_staff();
  v_late     boolean;
  v_paid     boolean;
  v_retain   boolean;
  v_by_owner boolean;
begin
  select * into s from public.settings where id = 1;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or (not v_staff and b.customer_id is distinct from auth.uid()) then
    raise exception 'Reserva no encontrada';
  end if;
  if b.status = 'cancelled' then
    raise exception 'La reserva ya está cancelada';
  end if;
  if not v_staff and b.starts_at <= now() then
    raise exception 'No puedes cancelar una reserva que ya comenzó';
  end if;

  v_by_owner := b.customer_id is not distinct from auth.uid();
  v_late := b.starts_at - now() < make_interval(hours => s.free_cancel_hours);
  v_paid := b.receipt_review in ('pending_review', 'approved') or b.amount_paid > 0;
  v_retain := case when v_staff and p_retain_deposit is not null then p_retain_deposit and v_paid
                   else v_late and v_paid end;

  update public.bookings
     set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(), expires_at = null,
         cancel_reason = case when v_by_owner and not v_staff then 'customer' else 'staff' end::public.cancel_reason,
         cancel_note = p_note,
         deposit_retained = v_retain,
         refund_due = case when v_retain then 0 else amount_paid end
   where id = b.id
  returning * into b;

  perform public.log_booking_event(b.id, 'cancelled',
    jsonb_build_object('late', v_late, 'deposit_retained', v_retain, 'note', p_note));

  if v_by_owner and not v_staff then
    perform public.notify_staff('booking_cancelled', 'Reserva cancelada por el cliente',
      'Reserva ' || b.code || ' del ' || public.fmt_local(b.starts_at)
      || case when v_retain then ' (cancelación tardía: se retiene el adelanto)' else '' end, b.id);
  else
    perform public.notify_user(b.customer_id, 'booking_cancelled', 'Reserva cancelada',
      'La administración canceló tu reserva del ' || public.fmt_local(b.starts_at) || '.'
      || coalesce(' Motivo: ' || p_note, ''), b.id);
  end if;
  return b;
end $$;

-- PERSONAL: registra un cobro en la cancha (saldo o pago total en efectivo).
create or replace function public.register_payment(p_booking_id uuid, p_amount numeric, p_note text default null)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  b  public.bookings;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede registrar pagos';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'El monto debe ser mayor a 0';
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.status <> 'confirmed' then
    raise exception 'Solo se pueden registrar pagos en reservas confirmadas';
  end if;
  if b.amount_paid + p_amount > b.total_price then
    raise exception 'El monto supera el saldo pendiente (Bs %)', b.total_price - b.amount_paid;
  end if;

  update public.bookings set amount_paid = amount_paid + p_amount where id = b.id returning * into b;
  perform public.log_booking_event(b.id, 'payment_registered', jsonb_build_object('amount', p_amount, 'note', p_note));
  return b;
end $$;

-- PERSONAL: marca como devuelto el monto pendiente de devolución.
create or replace function public.mark_refunded(p_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  b  public.bookings;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede registrar devoluciones';
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.refund_due <= 0 then
    raise exception 'No hay montos pendientes de devolución';
  end if;
  update public.bookings
     set refunded_amount = refunded_amount + refund_due, refund_due = 0
   where id = b.id
  returning * into b;
  perform public.log_booking_event(b.id, 'refunded', jsonb_build_object('amount', b.refunded_amount));
  return b;
end $$;

-- PERSONAL: marca (o desmarca) que el cliente no asistió. Al llegar al umbral, se bloquea la cuenta.
create or replace function public.mark_no_show(p_booking_id uuid, p_no_show boolean default true)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  s  public.settings;
  b  public.bookings;
  p  public.profiles;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede registrar inasistencias';
  end if;
  select * into s from public.settings where id = 1;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.status <> 'confirmed' then
    raise exception 'Solo se pueden marcar reservas confirmadas';
  end if;
  if b.starts_at > now() then
    raise exception 'El turno todavía no comenzó';
  end if;
  if b.no_show = p_no_show then
    return b;
  end if;

  update public.bookings set no_show = p_no_show where id = b.id returning * into b;
  perform public.log_booking_event(b.id, case when p_no_show then 'no_show' else 'no_show_reverted' end);

  if b.customer_id is not null then
    update public.profiles
       set no_show_count = greatest(no_show_count + case when p_no_show then 1 else -1 end, 0)
     where id = b.customer_id
    returning * into p;

    if p_no_show and not p.is_blocked and p.no_show_count >= s.no_show_block_threshold then
      update public.profiles set is_blocked = true, blocked_at = now() where id = p.id;
      perform public.notify_user(p.id, 'account_blocked', 'Cuenta bloqueada',
        'Tu cuenta fue bloqueada por ' || p.no_show_count || ' inasistencias. Comunícate con la administración.', b.id);
      perform public.notify_staff('customer_blocked', 'Cliente bloqueado',
        coalesce(nullif(p.full_name, ''), 'Un cliente') || ' fue bloqueado por inasistencias.', b.id);
    end if;
  end if;
  return b;
end $$;

-- PERSONAL: bloquea o desbloquea a un cliente. Al desbloquear se reinicia el contador de inasistencias.
create or replace function public.set_customer_blocked(p_user_id uuid, p_blocked boolean)
returns public.profiles language plpgsql security definer set search_path = '' as $$
declare
  p  public.profiles;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede bloquear o desbloquear clientes';
  end if;
  update public.profiles
     set is_blocked = p_blocked,
         blocked_at = case when p_blocked then now() end,
         no_show_count = case when p_blocked then no_show_count else 0 end
   where id = p_user_id and role = 'customer'
  returning * into p;
  if not found then
    raise exception 'Cliente no encontrado';
  end if;
  if not p_blocked then
    perform public.notify_user(p.id, 'account_unblocked', 'Cuenta desbloqueada', 'Ya puedes volver a reservar.', null);
  end if;
  return p;
end $$;

-- ADMIN: asigna roles (alta de empleados). Solo el administrador.
create or replace function public.set_user_role(p_user_id uuid, p_role public.user_role)
returns public.profiles language plpgsql security definer set search_path = '' as $$
declare
  p  public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede cambiar roles';
  end if;
  if p_user_id = auth.uid() and p_role <> 'admin' then
    raise exception 'No puedes quitarte el rol de administrador a ti mismo';
  end if;
  update public.profiles set role = p_role where id = p_user_id returning * into p;
  if not found then
    raise exception 'Usuario no encontrado';
  end if;
  return p;
end $$;

-- PÚBLICO: disponibilidad de un día en bloques de 30 min (para la tira de días + horarios).
-- No expone quién reservó. El frontend arma reservas de ≥ min_booking_minutes con bloques libres consecutivos.
create or replace function public.get_availability(p_date date)
returns table (slot_start timestamptz, slot_end timestamptz, is_available boolean,
               price_per_hour numeric, is_night boolean, has_promotion boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  s        public.settings;
  oh       public.opening_hours;
  v_today  date;
begin
  select * into s from public.settings where id = 1;
  v_today := (now() at time zone s.timezone)::date;
  if p_date < v_today or p_date > v_today + s.max_advance_days then
    return;
  end if;
  select * into oh from public.opening_hours o where o.weekday = extract(dow from p_date)::integer;
  if not found or not oh.is_open then
    return;
  end if;

  return query
  select g.slot,
         g.slot + interval '30 minutes',
         (g.slot > now()
          and not exists (
            select 1 from public.bookings b
            where b.status <> 'cancelled'
              and (b.status = 'confirmed' or b.expires_at is null or b.expires_at > now())
              and b.period && tstzrange(g.slot, g.slot + interval '30 minutes', '[)'))
          and not exists (
            select 1 from public.blocked_periods bp
            where tstzrange(bp.starts_at, bp.ends_at, '[)') && tstzrange(g.slot, g.slot + interval '30 minutes', '[)'))),
         sp.price_per_hour,
         sp.is_night,
         sp.promotion_id is not null
  from generate_series((p_date + oh.open_time) at time zone s.timezone,
                       ((p_date + oh.close_time) at time zone s.timezone) - interval '30 minutes',
                       interval '30 minutes') as g (slot)
  cross join lateral public.slot_price(g.slot) as sp
  order by g.slot;
end $$;

-- Genera las reservas concretas de las reservas fijas (hasta max_advance_days). Idempotente.
-- Lo ejecuta pg_cron a diario; el personal puede llamarlo tras crear una reserva fija.
-- Si el horario ya está ocupado ese día, simplemente se omite.
create or replace function public.generate_recurring_bookings()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  s         public.settings;
  rb        public.recurring_bookings;
  d         date;
  v_today   date;
  v_starts  timestamptz;
  v_ends    timestamptz;
  v_price   record;
  v_rows    integer;
  n         integer := 0;
  b_id      uuid;
begin
  if auth.uid() is not null and not public.is_staff() then
    raise exception 'Solo el personal puede generar reservas fijas';
  end if;
  select * into s from public.settings where id = 1;
  v_today := (now() at time zone s.timezone)::date;

  for rb in select * from public.recurring_bookings where is_active loop
    for d in
      select gs::date
      from generate_series(greatest(v_today, rb.valid_from),
                           least(v_today + s.max_advance_days, coalesce(rb.valid_until, v_today + s.max_advance_days)),
                           interval '1 day') as gs
    loop
      continue when extract(dow from d)::integer <> rb.weekday;
      v_starts := (d + rb.start_time) at time zone s.timezone;
      v_ends   := (d + rb.end_time) at time zone s.timezone;
      continue when v_starts <= now();
      continue when exists (select 1 from public.bookings x where x.recurring_booking_id = rb.id and x.starts_at = v_starts);
      continue when exists (select 1 from public.blocked_periods bp
                            where tstzrange(bp.starts_at, bp.ends_at, '[)') && tstzrange(v_starts, v_ends, '[)'));

      select * into v_price from public.calculate_booking_price(v_starts, v_ends);
      insert into public.bookings (customer_id, guest_name, guest_phone, starts_at, ends_at, status, source,
                                   total_price, deposit_amount, promotion_id, recurring_booking_id, created_by)
      values (rb.customer_id, rb.guest_name, rb.guest_phone, v_starts, v_ends, 'confirmed', 'recurring',
              v_price.total, 0, v_price.promotion_id, rb.id, rb.created_by)
      on conflict do nothing
      returning id into b_id;
      get diagnostics v_rows = row_count;
      if v_rows > 0 then
        n := n + 1;
        perform public.log_booking_event(b_id, 'created', jsonb_build_object('source', 'recurring'));
      end if;
    end loop;
  end loop;
  return n;
end $$;

-- Recordatorio in-app antes del turno (reminder_hours_before). Lo ejecuta pg_cron cada 5 min.
create or replace function public.send_booking_reminders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r  record;
  n  integer := 0;
begin
  for r in
    update public.bookings b
       set reminder_sent_at = now()
     where b.status = 'confirmed'
       and b.reminder_sent_at is null
       and b.customer_id is not null
       and b.starts_at > now()
       and b.starts_at <= now() + make_interval(hours => (select s.reminder_hours_before from public.settings s where s.id = 1))
    returning b.id, b.customer_id, b.starts_at
  loop
    n := n + 1;
    perform public.notify_user(r.customer_id, 'booking_reminder', 'Recordatorio de tu partido',
      'Tu turno es el ' || public.fmt_local(r.starts_at) || '. ¡Te esperamos!', r.id);
  end loop;
  return n;
end $$;

-- USUARIO: marca notificaciones como leídas (todas o las indicadas).
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns void language sql security definer set search_path = '' as $$
  update public.notifications
     set read_at = now()
   where user_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids))
$$;


-- =====================================================================
-- 5. REPORTES
-- =====================================================================

-- SOLO ADMIN: ingresos por período (day | week | month). Fecha = día del turno (hora local).
create or replace function public.report_income(p_from date, p_to date, p_group text default 'day')
returns table (period_start date, paid_bookings bigint, collected numeric, retained_deposits numeric,
               refunds numeric, net_income numeric)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_tz  text;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede ver los reportes de ingresos';
  end if;
  if p_group not in ('day', 'week', 'month') then
    raise exception 'Agrupación inválida: usa day, week o month';
  end if;
  select s.timezone into v_tz from public.settings s where s.id = 1;

  return query
  select date_trunc(p_group, b.starts_at at time zone v_tz)::date,
         count(*) filter (where b.amount_paid > 0),
         coalesce(sum(b.amount_paid), 0),
         coalesce(sum(b.amount_paid) filter (where b.deposit_retained), 0),
         coalesce(sum(b.refunded_amount + b.refund_due), 0),
         coalesce(sum(b.amount_paid - b.refunded_amount - b.refund_due), 0)
  from public.bookings b
  where (b.starts_at at time zone v_tz)::date between p_from and p_to
  group by 1
  order by 1;
end $$;

-- PERSONAL: resumen de reservas vs. canceladas (sin montos).
create or replace function public.report_bookings_summary(p_from date, p_to date)
returns table (total bigint, confirmed bigint, pending bigint, cancelled bigint,
               cancelled_by_customer bigint, cancelled_by_staff bigint, expired bigint,
               invalid_receipt bigint, late_cancellations bigint, no_shows bigint, booked_hours numeric)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_tz  text;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede ver reportes';
  end if;
  select s.timezone into v_tz from public.settings s where s.id = 1;

  return query
  select count(*),
         count(*) filter (where b.status = 'confirmed'),
         count(*) filter (where b.status = 'pending'),
         count(*) filter (where b.status = 'cancelled'),
         count(*) filter (where b.cancel_reason = 'customer'),
         count(*) filter (where b.cancel_reason = 'staff'),
         count(*) filter (where b.cancel_reason = 'expired'),
         count(*) filter (where b.cancel_reason = 'invalid_receipt'),
         count(*) filter (where b.deposit_retained),
         count(*) filter (where b.no_show),
         coalesce(round(sum(extract(epoch from (b.ends_at - b.starts_at)) / 3600)
                        filter (where b.status = 'confirmed')::numeric, 1), 0)
  from public.bookings b
  where (b.starts_at at time zone v_tz)::date between p_from and p_to;
end $$;

-- PERSONAL: ocupación por día de la semana y bloque horario (porcentaje de bloques confirmados).
create or replace function public.report_occupancy(p_from date, p_to date)
returns table (weekday smallint, slot_time time, total_slots bigint, booked_slots bigint, occupancy_pct numeric)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_tz  text;
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede ver reportes';
  end if;
  if p_to - p_from > 366 then
    raise exception 'El rango máximo es de un año';
  end if;
  select s.timezone into v_tz from public.settings s where s.id = 1;

  return query
  with slots as (
    select extract(dow from dd.day)::smallint as wd,
           gs.slot,
           exists (select 1 from public.bookings b
                   where b.status = 'confirmed'
                     and b.period && tstzrange(gs.slot, gs.slot + interval '30 minutes', '[)')) as booked
    from (select d::date as day from generate_series(p_from, p_to, interval '1 day') d) dd
    join public.opening_hours oh on oh.weekday = extract(dow from dd.day)::integer and oh.is_open
    cross join lateral generate_series((dd.day + oh.open_time) at time zone v_tz,
                                       ((dd.day + oh.close_time) at time zone v_tz) - interval '30 minutes',
                                       interval '30 minutes') as gs (slot)
  )
  select sl.wd,
         (sl.slot at time zone v_tz)::time,
         count(*),
         count(*) filter (where sl.booked),
         round(100.0 * count(*) filter (where sl.booked) / count(*), 1)
  from slots sl
  group by 1, 2
  order by 1, 2;
end $$;


-- =====================================================================
-- 6. TAREAS PROGRAMADAS (pg_cron, horarios en UTC)
-- =====================================================================
select cron.schedule('expire-pending-bookings',     '* * * * *',   $$select public.expire_pending_bookings()$$);
select cron.schedule('send-booking-reminders',      '*/5 * * * *', $$select public.send_booking_reminders()$$);
select cron.schedule('generate-recurring-bookings', '0 7 * * *',   $$select public.generate_recurring_bookings()$$); -- 03:00 hora Bolivia


-- =====================================================================
-- 7. SEGURIDAD
-- =====================================================================

-- ---------- RLS ----------
alter table public.profiles            enable row level security;
alter table public.settings            enable row level security;
alter table public.opening_hours       enable row level security;
alter table public.blocked_periods     enable row level security;
alter table public.promotions          enable row level security;
alter table public.recurring_bookings  enable row level security;
alter table public.bookings            enable row level security;
alter table public.notifications       enable row level security;
alter table public.booking_events      enable row level security;

-- profiles: cada uno ve y edita el suyo; el personal ve y edita todos (los campos sensibles los protege el trigger).
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_update_staff on public.profiles for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- Configuración pública (lectura) y editable por el personal.
create policy settings_read on public.settings for select to anon, authenticated using (true);
create policy settings_write on public.settings for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy opening_hours_read on public.opening_hours for select to anon, authenticated using (true);
create policy opening_hours_write on public.opening_hours for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy blocked_periods_read on public.blocked_periods for select to anon, authenticated using (true);
create policy blocked_periods_write on public.blocked_periods for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy promotions_read on public.promotions for select to anon, authenticated
  using (is_active or (select public.is_staff()));
create policy promotions_write on public.promotions for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy recurring_read on public.recurring_bookings for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_staff()));
create policy recurring_write on public.recurring_bookings for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- bookings: el cliente solo ve las suyas. NADIE inserta directo: solo vía RPC.
-- El personal puede actualizar (p. ej. notas); las transiciones de estado deben ir por RPC.
create policy bookings_read on public.bookings for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_staff()));
create policy bookings_update_staff on public.bookings for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy notifications_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy booking_events_read on public.booking_events for select to authenticated
  using ((select public.is_staff()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
       ('public-assets', 'public-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Comprobantes: ruta obligatoria '<user_id>/<booking_id>-<timestamp>.<ext>'.
create policy receipts_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy receipts_read_own_or_staff on storage.objects for select to authenticated
  using (bucket_id = 'receipts'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_staff())));

-- Fotos de la cancha y QR de pago: lectura pública (bucket público), escritura del personal.
create policy public_assets_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'public-assets' and (select public.is_staff()));
create policy public_assets_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'public-assets' and (select public.is_staff()));
create policy public_assets_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'public-assets' and (select public.is_staff()));

-- ---------- Permisos de funciones ----------
-- Por defecto nadie ejecuta; luego se habilita lo necesario.
revoke execute on all functions in schema public from public, anon, authenticated;

-- Públicas (sin login): ver disponibilidad y precios.
grant execute on function public.get_availability(date)                              to anon, authenticated;
grant execute on function public.calculate_booking_price(timestamptz, timestamptz)   to anon, authenticated;
grant execute on function public.slot_price(timestamptz)                             to anon, authenticated;

-- Usuarios autenticados (cada función valida internamente el rol).
grant execute on function public.is_staff()                                          to authenticated;
grant execute on function public.is_admin()                                          to authenticated;
grant execute on function public.fmt_local(timestamptz)                              to authenticated;
grant execute on function public.create_booking(timestamptz, timestamptz)            to authenticated;
grant execute on function public.create_manual_booking(timestamptz, timestamptz, uuid, text, text, boolean, text) to authenticated;
grant execute on function public.submit_receipt(uuid, text)                          to authenticated;
grant execute on function public.review_receipt(uuid, boolean, text)                 to authenticated;
grant execute on function public.cancel_booking(uuid, text, boolean)                 to authenticated;
grant execute on function public.register_payment(uuid, numeric, text)               to authenticated;
grant execute on function public.mark_refunded(uuid)                                 to authenticated;
grant execute on function public.mark_no_show(uuid, boolean)                         to authenticated;
grant execute on function public.set_customer_blocked(uuid, boolean)                 to authenticated;
grant execute on function public.set_user_role(uuid, public.user_role)               to authenticated;
grant execute on function public.generate_recurring_bookings()                       to authenticated;
grant execute on function public.mark_notifications_read(uuid[])                     to authenticated;
grant execute on function public.report_income(date, date, text)                     to authenticated;
grant execute on function public.report_bookings_summary(date, date)                 to authenticated;
grant execute on function public.report_occupancy(date, date)                        to authenticated;
-- Internas (solo las usan otras funciones o pg_cron): notify_user, notify_staff, log_booking_event,
-- assert_bookable, expire_pending_bookings, send_booking_reminders, handle_new_user,
-- protect_profile_fields, set_updated_at → sin grant.


-- =====================================================================
-- 8. REALTIME Y DATOS INICIALES
-- =====================================================================
alter publication supabase_realtime add table public.notifications, public.bookings;

-- Tarifas de ejemplo (AJUSTAR desde el panel de configuración).
insert into public.settings (id, day_rate_per_hour, night_rate_per_hour, night_starts_at)
values (1, 70, 80, '18:00')  -- Bs 70/h diurna · Bs 80/h nocturna
on conflict (id) do nothing;

-- Horario por defecto 08:00–23:00 todos los días (AJUSTAR desde el panel).
insert into public.opening_hours (weekday, is_open, open_time, close_time)
select d, true, '08:00', '23:00' from generate_series(0, 6) as d
on conflict (weekday) do nothing;

-- PRIMER ADMINISTRADOR: después de registrarte en la app, ejecuta en el SQL Editor:
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TU_EMAIL');

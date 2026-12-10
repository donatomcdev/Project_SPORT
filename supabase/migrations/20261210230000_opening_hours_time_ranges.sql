-- =====================================================================
-- Horario de atención con varias franjas por día (RN-03)
--
-- Antes: una sola fila por día (apertura y cierre).
-- Ahora: cada día puede tener 0, 1 o más franjas, con "puentes" sin atención.
--   Ej.: martes 08:00–12:30 y 19:00–23:00 (cerrado por la tarde).
--   Un día sin franjas = cerrado.
--
-- Cambios:
--   1. Nueva tabla opening_hours (una fila por franja) con los datos migrados.
--   2. assert_bookable: la reserva debe caber completa dentro de UNA franja.
--   3. get_availability: genera los bloques de 30 min de todas las franjas del día.
--   4. report_occupancy: cuenta los bloques de todas las franjas.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tabla
-- ---------------------------------------------------------------------
alter table public.opening_hours rename to opening_hours_legacy;

create table public.opening_hours (
  id          uuid primary key default gen_random_uuid(),
  weekday     smallint not null check (weekday between 0 and 6),   -- 0 = domingo … 6 = sábado (igual que extract(dow))
  open_time   time not null,
  close_time  time not null,                                       -- '24:00' = medianoche
  -- Minutos desde el domingo 00:00. Sirve para impedir franjas solapadas del mismo día.
  minute_range int4range generated always as (
    int4range(
      weekday * 1440 + (extract(hour from open_time) * 60 + extract(minute from open_time))::integer,
      weekday * 1440 + (extract(hour from close_time) * 60 + extract(minute from close_time))::integer,
      '[)'
    )
  ) stored,
  created_at  timestamptz not null default now(),
  constraint opening_hours_valid_range check (close_time > open_time),
  constraint opening_hours_half_hours check (
    extract(minute from open_time) in (0, 30) and extract(second from open_time) = 0
    and extract(minute from close_time) in (0, 30) and extract(second from close_time) = 0
  ),
  constraint opening_hours_no_overlap exclude using gist (minute_range with &&)
);

comment on table public.opening_hours is
  'Franjas de atención por día de la semana. Un día sin filas está cerrado. Las franjas de un mismo día no se solapan.';

create index opening_hours_weekday_idx on public.opening_hours (weekday, open_time);

-- Migrar los datos: cada día abierto pasa a tener una franja.
insert into public.opening_hours (weekday, open_time, close_time)
select weekday, open_time, close_time
from public.opening_hours_legacy
where is_open;

drop table public.opening_hours_legacy;

-- Seguridad (mismas reglas que la tabla anterior: lectura pública, escritura solo del personal).
alter table public.opening_hours enable row level security;

create policy opening_hours_read on public.opening_hours for select to anon, authenticated using (true);
create policy opening_hours_write on public.opening_hours for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));


-- ---------------------------------------------------------------------
-- 2. assert_bookable: la reserva debe caber dentro de una sola franja
-- ---------------------------------------------------------------------
create or replace function public.assert_bookable(p_starts timestamptz, p_ends timestamptz, p_enforce_advance boolean default true)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  s              public.settings;
  v_local_start  timestamp;
  v_local_end    timestamp;
  v_date         date;
  v_dow          integer;
  v_ranges       text;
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
  v_dow         := extract(dow from v_local_start)::integer;

  if p_enforce_advance and v_date > (now() at time zone s.timezone)::date + s.max_advance_days then
    raise exception 'Solo se puede reservar con hasta % días de anticipación', s.max_advance_days;
  end if;

  if not exists (select 1 from public.opening_hours o where o.weekday = v_dow) then
    raise exception 'La cancha está cerrada ese día';
  end if;

  -- close_time máximo es 24:00, así que una reserva nunca cruza la medianoche.
  if not exists (
    select 1 from public.opening_hours o
    where o.weekday = v_dow
      and v_local_start >= v_date + o.open_time
      and v_local_end   <= v_date + o.close_time
  ) then
    select string_agg(to_char(o.open_time, 'HH24:MI') || ' a ' || to_char(o.close_time, 'HH24:MI'), ' y ' order by o.open_time)
      into v_ranges
    from public.opening_hours o
    where o.weekday = v_dow;
    raise exception 'Fuera del horario de atención (%)', v_ranges;
  end if;

  if exists (
    select 1 from public.blocked_periods b
    where tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts, p_ends, '[)')
  ) then
    raise exception 'Ese horario está bloqueado por la administración';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- 3. get_availability: bloques de 30 min de todas las franjas del día
-- ---------------------------------------------------------------------
create or replace function public.get_availability(p_date date)
returns table (slot_start timestamptz, slot_end timestamptz, is_available boolean,
               price_per_hour numeric, is_night boolean, has_promotion boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  s        public.settings;
  v_today  date;
begin
  select * into s from public.settings where id = 1;
  v_today := (now() at time zone s.timezone)::date;
  if p_date < v_today or p_date > v_today + s.max_advance_days then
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
  from public.opening_hours o
  cross join lateral generate_series((p_date + o.open_time) at time zone s.timezone,
                                     ((p_date + o.close_time) at time zone s.timezone) - interval '30 minutes',
                                     interval '30 minutes') as g (slot)
  cross join lateral public.slot_price(g.slot) as sp
  where o.weekday = extract(dow from p_date)::integer
  order by g.slot;
end $$;


-- ---------------------------------------------------------------------
-- 4. report_occupancy: todas las franjas cuentan como bloques disponibles
-- ---------------------------------------------------------------------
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
    join public.opening_hours oh on oh.weekday = extract(dow from dd.day)::integer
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

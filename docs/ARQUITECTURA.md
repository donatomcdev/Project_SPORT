# Arquitectura — Web App de Reservas · Cancha de Futsal

## 1. Decisión de stack (todo gratuito)

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend + BFF | **Next.js** (App Router, TypeScript) | SSR y Server Actions, despliegue en Vercel sin configuración, gran ecosistema React. |
| UI | Tailwind CSS + shadcn/ui | Componentes accesibles y responsivos; el código queda en el proyecto (sin vendor lock-in). |
| Base de datos | **Supabase Postgres** | Restricciones de exclusión para evitar dobles reservas, funciones PL/pgSQL para la lógica y RLS. |
| Autenticación | Supabase Auth | Email + contraseña y Google OAuth incluidos. |
| Archivos | Supabase Storage | Comprobantes (bucket privado), fotos y QR (bucket público). |
| Tiempo real | Supabase Realtime | Campanita de notificaciones y disponibilidad en vivo. |
| Tareas programadas | pg_cron | Expiración (cada minuto), recordatorios (cada 5 min) y reservas fijas (diario). |
| Hosting | Vercel Hobby | Gratis, HTTPS y dominio `*.vercel.app`. |

**Límites del plan gratuito a tener en cuenta:**
- Supabase Free: 500 MB de BD, 1 GB de Storage y 50.000 usuarios activos al mes. El proyecto **se pausa tras 7 días sin actividad**; con uso diario no ocurre, pero conviene revisarlo.
- Vercel Hobby: está pensado para uso no comercial. Si el negocio crece, evalúa pasar al plan Pro.

## 2. Vista general

```mermaid
flowchart LR
  subgraph Cliente["Navegador (móvil / escritorio)"]
    UI[Next.js UI<br/>React + Tailwind]
  end
  subgraph Vercel
    SSR[Server Components<br/>+ Server Actions]
    MW[middleware.ts<br/>sesión y roles]
  end
  subgraph Supabase
    AUTH[Auth<br/>email + Google]
    DB[(Postgres<br/>tablas + RLS + RPC)]
    ST[Storage<br/>receipts / public-assets]
    RT[Realtime]
    CRON[pg_cron]
  end
  UI --> MW --> SSR
  SSR -- supabase.rpc() --> DB
  UI -- subida de comprobante --> ST
  UI -- suscripción --> RT
  RT -. cambios .-> DB
  CRON -- expira / recuerda / genera --> DB
  UI -- login --> AUTH
```

**Principio:** Next.js se encarga de la presentación y la orquestación; **las reglas de negocio están en Postgres** (funciones `SECURITY DEFINER` que validan el rol con `auth.uid()`). Así, la consistencia no depende del frontend y Claude Code no puede "olvidar" una regla en un componente.

## 3. Modelo de datos

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1"
  PROFILES ||--o{ BOOKINGS : "reserva"
  PROFILES ||--o{ RECURRING_BOOKINGS : "tiene"
  RECURRING_BOOKINGS ||--o{ BOOKINGS : "genera"
  PROMOTIONS ||--o{ BOOKINGS : "aplica"
  BOOKINGS ||--o{ BOOKING_EVENTS : "bitácora"
  BOOKINGS ||--o{ NOTIFICATIONS : "origina"
  PROFILES ||--o{ NOTIFICATIONS : "recibe"

  PROFILES { uuid id PK; text full_name; text phone; user_role role; int no_show_count; bool is_blocked }
  BOOKINGS { uuid id PK; text code; uuid customer_id FK; text guest_name; timestamptz starts_at; timestamptz ends_at; booking_status status; booking_source source; numeric total_price; numeric deposit_amount; numeric amount_paid; numeric refund_due; timestamptz expires_at; text receipt_path; receipt_review receipt_review; cancel_reason cancel_reason; bool deposit_retained; bool no_show }
  RECURRING_BOOKINGS { uuid id PK; smallint weekday; time start_time; time end_time; date valid_from; date valid_until; bool is_active }
  PROMOTIONS { uuid id PK; text name; numeric price_per_hour; date valid_from; date valid_until; smallint_arr weekdays; time start_time; time end_time }
  NOTIFICATIONS { uuid id PK; uuid user_id FK; text type; text title; uuid booking_id FK; timestamptz read_at }
  BOOKING_EVENTS { bigint id PK; uuid booking_id FK; text event; uuid actor_id; jsonb data }
```

Tablas de configuración sin relaciones: `settings` (una sola fila), `opening_hours` (una fila por franja de atención; un día puede tener varias o ninguna) y `blocked_periods`.

**Restricción clave:**
```sql
constraint bookings_no_overlap exclude using gist (period with &&) where (status <> 'cancelled')
```

## 4. Catálogo de funciones RPC

| Función | Quién | Qué hace |
|---|---|---|
| `get_availability(date)` | público | Bloques de 30 min del día con disponibilidad, precio, nocturno y promo. |
| `calculate_booking_price(starts, ends)` | público | Total, adelanto y promoción aplicada (para mostrar el resumen). |
| `create_booking(starts, ends)` | cliente | Valida, calcula el precio y crea la reserva Pendiente (expira en 10 min). |
| `submit_receipt(booking_id, path)` | cliente | Registra el comprobante subido y confirma la reserva. |
| `cancel_booking(booking_id, note?, retain_deposit?)` | cliente / personal | Cancela aplicando RN-12 y RN-13. |
| `create_manual_booking(...)` | personal | Reserva confirmada para un cliente o un invitado. |
| `review_receipt(booking_id, approve, note?)` | personal | Aprueba (cobra el adelanto) o rechaza (anula). |
| `register_payment(booking_id, amount, note?)` | personal | Cobro del saldo en la cancha. |
| `mark_refunded(booking_id)` | personal | Marca la devolución como pagada. |
| `mark_no_show(booking_id, bool)` | personal | Marca o desmarca la inasistencia y bloquea al llegar a 3. |
| `set_customer_blocked(user_id, bool)` | personal | Bloquea o desbloquea (al desbloquear, el contador vuelve a 0). |
| `set_user_role(user_id, role)` | admin | Alta y baja de empleados. |
| `generate_recurring_bookings()` | personal / cron | Genera las reservas fijas de los próximos 30 días (idempotente). |
| `mark_notifications_read(ids?)` | usuario | Marca notificaciones como leídas. |
| `report_income(from, to, group)` | admin | Ingresos por día, semana o mes. |
| `report_bookings_summary(from, to)` | personal | Reservas vs. canceladas por motivo, inasistencias y horas. |
| `report_occupancy(from, to)` | personal | % de ocupación por día de la semana y bloque. |

Errores: todas lanzan mensajes **en español listos para mostrar** (ej.: "Ese horario ya fue reservado por otra persona…").

## 5. Flujo principal: reserva online

```mermaid
sequenceDiagram
  actor C as Cliente
  participant UI as Next.js
  participant DB as Postgres (RPC)
  participant ST as Storage
  actor P as Personal
  C->>UI: elige día, hora y duración
  UI->>DB: calculate_booking_price()
  DB-->>UI: total Bs 80 · adelanto Bs 16
  C->>UI: Confirmar
  UI->>DB: create_booking()
  DB-->>UI: reserva Pendiente (expires_at = +10 min)
  UI-->>C: QR + cuenta regresiva
  C->>ST: sube foto a receipts/{uid}/{bookingId}-{ts}.jpg
  UI->>DB: submit_receipt(id, path)
  DB-->>UI: Confirmada
  DB-)P: notificación "Nuevo comprobante por validar" (Realtime)
  P->>DB: review_receipt(id, true)
  DB-)C: notificación "Pago validado"
```

Si el cliente no sube el comprobante: `pg_cron` ejecuta `expire_pending_bookings()` cada minuto. Además, `create_booking` lo llama antes de insertar, de modo que el horario se libera **al instante** para el siguiente cliente.

## 6. Tareas programadas (pg_cron, en UTC)
| Job | Frecuencia | Función |
|---|---|---|
| `expire-pending-bookings` | cada minuto | Cancela las pendientes vencidas y notifica. |
| `send-booking-reminders` | cada 5 min | Recordatorio in-app 2 h antes del turno. |
| `generate-recurring-bookings` | 07:00 UTC (03:00 en Bolivia) | Genera las reservas fijas a 30 días. |

## 7. Seguridad
- **RLS:** el cliente solo lee sus reservas y notificaciones; el personal lee todo; nadie inserta reservas directamente (solo por RPC).
- **Trigger `protect_profile_fields`:** un usuario no puede cambiar su propio rol, bloqueo ni contador de inasistencias.
- **Storage:** en el bucket privado `receipts`, cada cliente solo sube y lee los archivos de su carpeta `{uid}/`; el personal lee todos. Se muestran con `createSignedUrl` (60 s).
- **Funciones:** `revoke execute` por defecto; solo se otorgan las necesarias. Las internas (notificaciones, bitácora, cron) no se pueden llamar desde el cliente.
- **Middleware:** refresca la sesión (`@supabase/ssr`), redirige a `/login` en las rutas de cliente y verifica el rol en `/admin/**`. En el servidor, cada página admin vuelve a verificar el rol con `is_staff()` o `is_admin()`.

## 8. Variables de entorno
```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon/publishable key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000        # en Vercel: https://<app>.vercel.app
SUPABASE_SERVICE_ROLE_KEY=<solo servidor, idealmente no usarla>
```

## 9. Configuración externa necesaria
1. **Supabase:** crear el proyecto (proyecto `Project_SPORT_SP`, id `lyzaivklkcopzzabqyoz`, región `sa-east-1` São Paulo; migración ya aplicada) y aplicar la migración (con la Supabase CLI, el SQL Editor o el conector de Supabase de Claude).
2. **Google OAuth:** en Google Cloud Console, crear credenciales OAuth (Web) con la URI de redirección `https://<project>.supabase.co/auth/v1/callback`. Pegar el Client ID y el Secret en Supabase → Authentication → Providers → Google.
3. **Supabase Auth → URL Configuration:** Site URL y Redirect URLs (`http://localhost:3000/auth/callback`, `https://<app>.vercel.app/auth/callback`).
4. **Primer admin:** registrarse en la app y ejecutar `update public.profiles set role='admin' where id = (select id from auth.users where email='TU_EMAIL');`.
5. **Vercel:** importar el repositorio de GitHub y cargar las variables de entorno.

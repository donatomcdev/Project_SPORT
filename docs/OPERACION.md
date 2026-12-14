# Operación y configuración · Vico's Sport

Guía para retomar el desarrollo o reparar la web app. Aquí está **cómo está configurado todo** a la fecha (14/12/2026, fin de la Fase 8 salvo la carga de datos reales).
**Nunca escribas aquí claves ni contraseñas:** solo nombres de variables y dónde se configuran.

## 1. Servicios y direcciones

| Servicio | Dato |
|---|---|
| Producción | https://project-sport-pi.vercel.app (ojo: `vicos-sport.vercel.app` **no** es nuestra) |
| Repositorio | https://github.com/donatomcdev/Project_SPORT, rama `main` |
| Vercel | equipo **DMC_Dev**, proyecto conectado al repo; cada push a `main` se publica solo |
| Supabase | proyecto `Project_SPORT_SP`, id `lyzaivklkcopzzabqyoz`, región São Paulo (sa-east-1), plan Free |
| Google Cloud | proyecto **Vico's Sport**, cliente OAuth "Aplicación web" para el login con Google |
| Diseño | Figma: https://www.figma.com/design/GS3VeaVZmlOKzaFp2NCP9i/Project_SPORT_Dise%C3%B1o |

## 2. Variables de entorno

Las mismas en `.env.local` (local, no se sube a GitHub) y en Vercel → Settings → Environment Variables:

| Variable | Valor / de dónde sale |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://lyzaivklkcopzzabqyoz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys → *publishable key* |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` en local · `https://project-sport-pi.vercel.app` en Vercel |

- **No existe** `SUPABASE_SERVICE_ROLE_KEY` en Vercel y no hace falta: toda la lógica corre en funciones RPC con RLS.
- Plantilla: `.env.example`.
- Solo para pruebas E2E: `.env.test.local` (ver §7). Hoy está borrado.

## 3. Supabase

### Auth
- **Proveedores:** Email (con confirmación por correo) y Google.
- **URL Configuration:**
  - Site URL: `https://project-sport-pi.vercel.app`
  - Redirect URLs:
    - `https://project-sport-pi.vercel.app/auth/callback`
    - `http://localhost:3000/auth/callback`
- **Google:** Client ID y Client Secret pegados en Authentication → Providers → Google. Salen del cliente OAuth de Google Cloud.
- **Opcional, no hecho:** protección contra contraseñas filtradas (puede requerir plan Pro).

### Base de datos
- **Toda la lógica de negocio** está en funciones RPC (ver `CLAUDE.md`).
- RLS activo en las 9 tablas.
- La anti-doble-reserva la garantiza la restricción `bookings_no_overlap`.
- **Migraciones aplicadas**, en el mismo orden que `supabase/migrations/`:
  1. `esquema_inicial`
  2. `opening_hours_time_ranges`
  3. `profile_avatars`
  4. `set_opening_hours`
  5. `clear_notifications`
  6. `staff_booking_reminders`
  7. `reminder_minutes`
  8. `delete_customer`
  9. `payment_qr_reminder`
- **Cambios en la base:** siempre una migración **nueva**; nunca edites una ya aplicada. Después, actualiza `src/types/database.ts`.
- **Tipos de `src/types/database.ts`:** se generan con el conector de Supabase o con `npm run db:types`, aunque la CLI no tiene sesión iniciada en esta PC. El archivo tiene alias agregados a mano (`ProfileRow`, `BookingRow`, …): consérvalos si lo regeneras.

### Procesos programados (pg_cron, hora UTC; La Paz = UTC−4)
| Job | Horario | Qué hace |
|---|---|---|
| `expire-pending-bookings` | cada minuto | Cancela como "vencida" la reserva pendiente sin comprobante tras `pending_expiry_minutes` (10) |
| `send-booking-reminders` | cada 5 min | Recordatorios de reservas a clientes y personal |
| `generate-recurring-bookings` | 07:00 UTC (03:00 La Paz) | Crea las reservas de los clientes fijos |
| `remind-payment-qr` | domingos 12:00 y 22:00 UTC (08:00 y 18:00 La Paz) | Avisa a los administradores que suban el QR de la semana; no avisa si ya se subió ese domingo |

Para revisarlos: SQL Editor → `select * from cron.job;` (historial en `cron.job_run_details`).

### Storage
| Bucket | Público | Contenido |
|---|---|---|
| `public-assets` | sí | QR de pago y fotos de la cancha (se suben desde Configuración) |
| `avatars` | sí | Fotos de perfil |
| `receipts` | **no** | Comprobantes de pago; cada cliente solo ve los suyos, el personal ve todos |

### Configuración del negocio (tabla `settings`, editable en /admin/configuracion)
- **Tarifas:** día Bs 70/h y noche Bs 80/h desde las 18:00.
- **Reservas:**
  - adelanto 20 %
  - duración mínima 60 min, en bloques de 30 min
  - hasta 30 días de anticipación
- **Cancelaciones e inasistencias:**
  - cancelación gratis hasta 12 h antes
  - bloqueo automático a las 3 inasistencias
- **QR de pago:** se cambia **cada domingo** y dura una semana. `payment_qr_updated_at` se actualiza solo al subirlo.

## 4. Roles y cuentas
- **Roles:** `customer`, `employee` y `admin`. La cuenta de Drakho es admin.
- **Desde Más → Empleados**, un admin puede:
  - dar o quitar el rol de empleado;
  - nombrar o quitar otros administradores. Nadie puede quitarse su propio rol de admin.
- **Eliminar cuenta de cliente:** desde la ficha del cliente, solo un admin (`delete_customer`).
  - Las reservas pasadas quedan como "Cliente eliminado", para no alterar los reportes.
  - No se puede si el cliente tiene reservas próximas.
  - Si tenía foto, hay que borrarla a mano en `avatars`.
- El trigger `protect_profile_fields` impide que alguien que no es admin cambie el rol, el bloqueo o las inasistencias.

## 5. App (frontend)
- **Framework:** Next.js 16.5 (App Router, `cacheComponents`).
  - La protección de rutas está en `src/proxy.ts`, que reemplaza a `middleware.ts`.
  - El rol se verifica de nuevo en el servidor con `requireStaff` / `requireAdmin` (`src/lib/auth/session.ts`).
- **Caché:**
  - Datos públicos de la cancha en `src/lib/data/court.ts`, con la etiqueta `court` y duración de minutos.
  - Al editar la configuración se llama `updateTag("court")`.
- **Íconos y título:**
  - `src/app/favicon.ico`, `icon.png` y `apple-icon.png`, generados desde `src/assets/brand/logo.png`.
  - Todas las páginas se titulan "Vico's Sport".
- **App instalable (PWA):**
  - `src/app/manifest.ts`, más los íconos de `public/icons/` (`icon-*` y `maskable-*`).
  - Tarjeta "Instala la app" en el inicio y en el perfil: `src/components/pwa/install-app.tsx`. Android usa el aviso nativo; iPhone muestra los pasos de Compartir → Agregar a inicio.
  - No hay service worker: no hace falta para instalar.
- **Ticket de reserva (PNG):**
  - Ruta `/mis-reservas/[id]/ticket`, generada con Satori.
  - Fuentes en `src/assets/fonts/` e incluidas en el despliegue con `outputFileTracingIncludes` en `next.config.ts`.

## 6. Comandos
```bash
npm run dev          # http://localhost:3000 (usa la base de producción)
npm run lint
npm run typecheck
npm run test         # Vitest (65 pruebas)
npm run build
npm run test:e2e     # Playwright (ver §7 antes)
```
**Antes de cada commit:** `lint`, `typecheck`, `test` y `build`, todos sin errores. Los commits siguen el formato `tipo(ámbito): descripción` en español y **Drakho aprueba cada uno antes de subirlo**.

## 7. Pruebas E2E (Playwright)
- **Archivos:** `e2e/flows.spec.ts` y `e2e/helpers.ts`. Cubren los 6 criterios de SPEC §8.
- **Entorno:** corren contra `localhost:3000`, que a su vez usa **la base de producción**.
- **Para repetirlas:**
  1. Crea 3 cuentas ficticias **por SQL**, con correo ya confirmado, para que Supabase no envíe correos reales: `e2e-cliente1@vicos.test`, `e2e-cliente2@vicos.test` y `e2e-empleado@vicos.test` (esta última con rol `employee`). Usa nombres "E2E Cliente Uno", "E2E Cliente Dos" y "E2E Empleado", con celular.
  2. Crea `.env.test.local` con `E2E_CUSTOMER1_EMAIL`, `E2E_CUSTOMER2_EMAIL`, `E2E_EMPLOYEE_EMAIL` y `E2E_PASSWORD`.
  3. Ejecuta `npx playwright install chromium`, la primera vez.
  4. Corre `npx playwright test e2e/flows.spec.ts --project=mobile --trace off`.
  5. La prueba de expiración (`@lento`) tarda unos 11 minutos. Mientras corre, **nadie debe tocar las reservas de prueba** desde el panel.
  6. Al terminar, **borra los datos de prueba**: reservas, `booking_events`, notificaciones, cuentas y comprobantes en `receipts`. Antes, muéstrale la lista a Drakho.
- **Sin las variables**, las pruebas E2E se saltan solas.

## 8. Pendientes
- **Manual (Drakho):** borrar en Supabase → Storage → `receipts` la carpeta `ba732c04-1404-46af-b01a-824467e636fb`, con 3 imágenes de comprobantes de prueba. Supabase no permite borrarlas por SQL.
- **Cargar datos reales:** horarios, tarifas, fotos y reglas.
- **Opcionales no hechos:**
  - índices para 9 llaves foráneas (aviso de rendimiento de Supabase);
  - protección de contraseñas filtradas;
  - unificar los colores de marca y la parte genérica del inicio, que vienen de la revisión de diseño;
  - mostrar la disponibilidad sin cuenta.

## 9. Reparaciones frecuentes
- **El login con Google falla o vuelve a otra dirección:** revisa la Site URL y las Redirect URLs de Supabase (§3). En Google Cloud, la URI de redirección autorizada debe ser `https://lyzaivklkcopzzabqyoz.supabase.co/auth/v1/callback`.
- **Los cambios de configuración no se ven en la web:** espera unos minutos, por la caché de `court`, o vuelve a guardar desde Configuración.
- **Las reservas pendientes no vencen o no llegan recordatorios:** revisa `cron.job_run_details` en el SQL Editor.
- **Supabase Free pausa el proyecto tras 7 días sin uso:** reactívalo desde el dashboard.
- **Ver errores en producción:**
  - Vercel → proyecto → *Logs*;
  - Supabase → *Logs* (API, Auth, Postgres).
- **Volver a una versión anterior:** Vercel → *Deployments* → elige un despliegue → *Promote to Production*. El código se revierte con `git revert`.

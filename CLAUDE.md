# CLAUDE.md — Web App de Reservas · Cancha de Futsal

Este archivo es el contexto para **Claude Code**: léelo completo antes de cada tarea.

## Qué estamos construyendo
Una web app **responsiva (mobile-first)** para gestionar las reservas de **una cancha de futsal** en Bolivia.
- **Clientes**: se registran (email o Google), ven la disponibilidad, reservan, suben el comprobante del adelanto y gestionan sus reservas.
- **Personal** (administrador y empleado): agenda, reservas manuales, validación de comprobantes, inasistencias, configuración y reportes.

Documentos de referencia (son la fuente de verdad, en este orden):
1. `docs/SPEC.md`: requisitos, reglas de negocio (RN-xx) y pantallas.
2. `docs/ARQUITECTURA.md`: stack, estructura de carpetas, modelo de datos y flujos.
3. `supabase/migrations/20261210000000_esquema_inicial.sql`: esquema, RLS y **toda la lógica de negocio en funciones RPC**.
4. `docs/PLAN.md`: fases de desarrollo con su checklist. **Trabaja una fase a la vez.**
5. `docs/OPERACION.md`: configuración real de Supabase, Vercel, Google, procesos programados, pruebas E2E y cómo reparar.

## Stack
- **Next.js** (última versión estable, App Router, TypeScript estricto, Server Components por defecto).
- **Supabase**: Postgres, Auth (email + Google), Storage, Realtime y pg_cron. Cliente con `@supabase/ssr`.
- **UI**: Tailwind CSS + shadcn/ui; íconos de `lucide-react`.
- **Formularios**: React Hook Form + Zod.
- **Fechas**: `date-fns` + `@date-fns/tz` (zona horaria `America/La_Paz`).
- **Reportes**: `exceljs` (Excel) y `jspdf` + `jspdf-autotable` (PDF), generados en el cliente.
- **Pruebas**: Vitest (unitarias) y Playwright (E2E de los flujos críticos).
- **Hosting**: Vercel (plan Hobby) + Supabase (plan Free).

## Reglas de oro (no negociables)
1. **La lógica de negocio vive en la base de datos.** Crear, cancelar, confirmar, validar comprobantes, marcar inasistencias, calcular precios y bloquear clientes se hace **solo** con las funciones RPC (`supabase.rpc(...)`). El frontend **nunca** inserta ni modifica `bookings` directamente ni calcula precios definitivos.
2. **La anti-doble-reserva la garantiza Postgres** (restricción `bookings_no_overlap`). En la UI, captura el error y muestra el mensaje que devuelve la RPC.
3. **Las fechas se guardan en UTC** (`timestamptz`) y **se muestran en `America/La_Paz`**. Nunca uses la zona horaria del navegador para la lógica: convierte con `@date-fns/tz`.
4. **Montos en bolivianos**, con el formato `Bs 1.250,00` (`Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' })`).
5. **Seguridad**: RLS activo en todas las tablas. Nunca uses la `service_role` key en el cliente ni la expongas con `NEXT_PUBLIC_`. Protege las rutas `/admin/**` con middleware **y** verifica el rol en el servidor.
6. **Toda la UI en español** (textos, mensajes de error, validaciones Zod). Código, nombres de variables y commits en inglés.
7. **Mobile-first**: diseña primero para 360 px de ancho; botones táctiles de al menos 44 px; el panel admin también debe usarse desde el celular.
8. **Si cambias la base de datos**, crea una **nueva** migración en `supabase/migrations/` (nunca edites una ya aplicada) y regenera los tipos.

## Comandos
```bash
npm run dev            # desarrollo en http://localhost:3000
npm run build          # build de producción (debe pasar sin errores antes de cerrar una fase)
npm run lint           # ESLint
npm run typecheck      # next typegen && tsc --noEmit
npm run test           # Vitest
npm run test:e2e       # Playwright
npx supabase gen types typescript --project-id lyzaivklkcopzzabqyoz > src/types/database.ts   # tipos de la BD
```

## Estructura de carpetas
```
src/
  app/
    (public)/            # inicio, info de la cancha, login, registro
    (cliente)/           # reservar, mis-reservas, perfil   → requiere sesión
    admin/               # agenda, comprobantes, clientes, configuracion, reportes → requiere rol staff
    auth/callback/       # callback OAuth de Google
  components/
    ui/                  # shadcn/ui
    booking/             # DayStrip, SlotGrid, BookingSummary, ReceiptUpload, CountdownTimer
    admin/               # AgendaDay, AgendaWeek, ReceiptReviewCard, ...
    notifications/       # NotificationBell (Realtime)
  lib/
    supabase/            # client.ts, server.ts, middleware.ts
    rpc/                 # wrappers tipados de cada RPC (bookings.ts, admin.ts, reports.ts)
    dates.ts             # helpers de zona horaria La Paz
    money.ts             # formateo de Bs
    whatsapp.ts          # enlaces wa.me con mensajes prearmados
  types/database.ts      # generado por Supabase CLI (o el conector de Supabase)
  proxy.ts               # Next.js 16 renombró middleware.ts → proxy.ts (misma función)
supabase/migrations/
docs/
```

## Convenciones
- Los Server Components leen datos; las mutaciones van por **Server Actions** que llaman a las RPC y luego `revalidatePath`.
- Cada RPC tiene un wrapper en `src/lib/rpc/*` que devuelve `{ data, error }` con el mensaje de error en español tal como lo da la BD.
- Componentes en PascalCase; hooks `useXxx`; rutas en español y kebab-case (`/mis-reservas`).
- Estados de reserva en la UI: `pending` → "Pendiente de pago", `confirmed` → "Confirmada", `cancelled` → "Cancelada". Si `no_show` es verdadero, se agrega la etiqueta "No asistió".
- Colores de estado: pendiente = ámbar, confirmada = verde, cancelada = gris, no asistió = rojo, comprobante por revisar = azul.
- Commits pequeños en formato Conventional Commits (`feat:`, `fix:`, `chore:`).

## Cómo trabajar en este proyecto
- Antes de programar una fase, **lee la sección correspondiente de `docs/PLAN.md` y `docs/SPEC.md`** y propone un plan breve.
- Al terminar una fase: `npm run lint && npm run typecheck && npm run build` sin errores, marca los checkboxes en `docs/PLAN.md` y resume qué se hizo.
- Si una regla de negocio no está clara, **pregunta** antes de inventarla. Las reglas están numeradas (RN-01, RN-02…) en `docs/SPEC.md`.
- El desarrollador tiene nivel **intermedio**: explica brevemente las decisiones no obvias, en español.

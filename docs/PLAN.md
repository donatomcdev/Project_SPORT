# Plan de desarrollo — Web App de Reservas · Cancha de Futsal

Trabaja **una fase a la vez**. Al cerrar cada fase: `npm run lint && npm run typecheck && npm run build` sin errores, prueba manual en el celular (o con DevTools a 360 px) y un commit.
Cada fase trae un **prompt sugerido** para pegar en Claude Code.

---

## Fase 0 · Preparación (≈ 1 día)
- [x] Crear el repositorio en GitHub y clonarlo en `D:\2-PROYECTOS VARIOS\0_Proyecto_Sport`.
- [x] Crear el proyecto Next.js (TypeScript, Tailwind, ESLint, App Router, carpeta `src/`).
- [x] Instalar shadcn/ui, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `@date-fns/tz`, `lucide-react`.
- [x] Crear el proyecto en Supabase (Project_SPORT_SP, São Paulo) y aplicar la migración inicial.
- [x] Generar los tipos en `src/types/database.ts`.
- [x] Crear `.env.local` (ver `.env.example`).
- [x] Configurar los scripts `typecheck`, `test` y `test:e2e`.

> **Prompt:** "Lee CLAUDE.md y docs/ARQUITECTURA.md. Ejecuta la Fase 0 de docs/PLAN.md: inicializa el proyecto Next.js en esta carpeta (sin borrar CLAUDE.md, docs/ ni supabase/), instala las dependencias, configura shadcn/ui con un tema verde césped, crea src/lib/supabase/{client,server,middleware}.ts con @supabase/ssr y los helpers src/lib/dates.ts (zona America/La_Paz) y src/lib/money.ts (Bs). Explícame cada paso."

## Fase 1 · Autenticación, perfiles y layout (≈ 2 días)
- [x] Login y registro con email + contraseña, recuperación de contraseña.
- [x] Botón "Continuar con Google" y ruta `/auth/callback`.
- [x] Middleware: protege `(cliente)` y `/admin/**` (rol staff).
- [x] Pantalla `/perfil/completar` obligatoria si falta el celular (RN-18).
- [x] Layout responsivo: barra inferior en el celular, menú lateral del admin en escritorio, header con el nombre de la cancha.
- [x] Página `/perfil`.
- [x] Tema visual de Vico's Sport (Figma) y pantalla Splash.
- [x] Horarios con varias franjas por día (migración `20261210230000_opening_hours_time_ranges`, RN-03).

> **Prompt:** "Implementa la Fase 1 de docs/PLAN.md según SPEC §4.1 y §5. Usa Server Actions para los formularios con validación Zod en español. El middleware debe redirigir a /login si no hay sesión y a / si un cliente entra a /admin."

## Fase 2 · Disponibilidad y reserva (≈ 3 días)
- [x] Componente `DayStrip`: hoy + 30 días, deslizable, con el día seleccionado resaltado.
- [x] Componente `SlotGrid`: datos de `get_availability(date)`, estados libre, ocupado y pasado, y etiquetas Nocturno y Promo.
- [x] Selector de duración (1 h, 1 h 30, 2 h…) limitado a bloques libres consecutivos y al cierre.
- [x] Resumen con `calculate_booking_price` (total, adelanto y saldo).
- [x] `create_booking`, manejando los errores de la RPC (horario tomado, cuenta bloqueada, sin celular).
- [x] Páginas públicas `/` y `/reglas` (leen `settings`, `opening_hours` y `promotions`).

> **Prompt:** "Implementa la Fase 2 (SPEC RF-05, RF-06, RN-02 a RN-07, RN-11). La UI no calcula precios: usa las RPC get_availability y calculate_booking_price. Escribe tests en Vitest para la lógica que arma las duraciones válidas a partir de los bloques libres."

## Fase 3 · Pago del adelanto, mis reservas y cancelación (≈ 3 días)
- [x] `/reservar/[id]/pago`: QR (`settings.payment_qr_path`), datos bancarios, monto y `CountdownTimer` con `expires_at`.
- [x] `ReceiptUpload`: sube a `receipts/{uid}/{bookingId}-{timestamp}.{ext}` (comprime las imágenes en el cliente a ≤ 1 MB) y luego llama a `submit_receipt`.
- [x] Al llegar a 0 la cuenta regresiva, muestra "El horario se liberó" con un botón para volver a reservar.
- [x] `/mis-reservas`: Próximas / Historial, estados y acciones.
- [x] Cancelación con un diálogo que advierte si es tardía (RN-12) y llama a `cancel_booking`.

> **Prompt:** "Implementa la Fase 3 (SPEC RF-07 a RF-09, RN-08 a RN-10 y RN-12). El diálogo de cancelación debe calcular si faltan menos de 12 h (settings.free_cancel_hours) solo para mostrar la advertencia; la decisión final la toma la RPC cancel_booking."

## Fase 4 · Panel admin: agenda y operación (≈ 4 días)
- [x] `/admin` Agenda diaria (lista) y semanal (grilla), con colores por estado.
- [x] Reserva manual (`create_manual_booking`): buscador de clientes o datos de un invitado, y un check de "adelanto pagado".
- [x] `/admin/reservas/[id]`: detalle, comprobante (URL firmada), bitácora y acciones: `cancel_booking` (con la opción de retener), `register_payment`, `mark_no_show`, `mark_refunded`.
- [x] Botones de WhatsApp (`src/lib/whatsapp.ts`) con plantillas.
- [x] `/admin/comprobantes`: bandeja de `receipt_review = 'pending_review'` con aprobar y rechazar.
- [x] `/admin/clientes` (bloquear y desbloquear) y `/admin/empleados` (solo el admin, `set_user_role`).

> **Prompt:** "Implementa la Fase 4 (SPEC RF-10 a RF-14, RN-13 a RN-15, RN-17, RN-20). La agenda diaria debe ser cómoda en el celular. Oculta /admin/empleados si el usuario no es admin y verifica el rol también en el servidor."

## Fase 5 · Configuración (≈ 3 días)
- [x] Pestañas: Horarios · Bloqueos · Tarifas y promos · Reservas fijas · Cancha · Parámetros.
- [x] Reservas fijas: al guardar, llamar a `generate_recurring_bookings()` y mostrar cuántas se generaron.
- [x] Subida de fotos y del QR al bucket `public-assets`.
- [x] Mapa de la cancha (iframe de OpenStreetMap con lat y lng; gratis, sin API key).
- [x] Foto de perfil (clientes y personal): por defecto la de Google si entró con Google, o sus iniciales si no hay foto; además puede subir una foto de la galería desde Perfil (se comprime en el navegador). Se ve en Perfil, la barra superior y la agenda y el detalle del admin.
- [x] Agenda: tocar un espacio libre abre la Reserva manual con el día y la hora cargados, en la vista por día y por semana (se mantiene el botón "Reserva manual").

> **Prompt:** "Implementa la Fase 5 (SPEC RF-15, RN-03 a RN-06 y RN-16). Cada pestaña es un formulario independiente con Zod y un toast de confirmación."

## Fase 6 · Notificaciones (≈ 2 días)
- [x] `NotificationBell` con una suscripción Realtime a `notifications` (filtro `user_id=eq.{uid}`), contador y lista.
- [x] `mark_notifications_read`.
- [x] Contador en vivo de comprobantes pendientes en el menú admin.
- [x] Refresco en vivo de `SlotGrid` al cambiar `bookings` (o refetch al enfocar la página).

> **Prompt:** "Implementa la Fase 6 (SPEC RF-17 a RF-20). Asegúrate de cerrar las suscripciones Realtime al desmontar los componentes."

## Fase 7 · Reportes (≈ 3 días)
- [x] `/admin/reportes` con un filtro de fechas y agrupación diaria, semanal o mensual.
- [x] Ingresos (`report_income`, solo admin), Reservas vs. canceladas (`report_bookings_summary`) y Ocupación (`report_occupancy`, mapa de calor).
- [x] Gráficos con Recharts (gratuito); exportar con `exceljs` y `jspdf` + `jspdf-autotable`.

> **Prompt:** "Implementa la Fase 7 (SPEC RF-16). La pestaña Ingresos solo se renderiza para el admin. Los montos van en formato Bs y las fechas en hora de La Paz."

## Fase 8 · Calidad y despliegue (≈ 2 días)
- [x] Tests E2E con Playwright de los 6 criterios de aceptación de SPEC §8.
- [x] Revisión de seguridad: Supabase Advisors (security y performance) y RLS probadas con dos usuarios.
- [x] Lighthouse móvil ≥ 90 (Performance y Accesibilidad).
- [x] Desplegar en Vercel, configurar las URLs de Auth y Google OAuth para producción, y crear el primer admin.
- [ ] Cargar los datos reales: horarios, tarifas, QR, fotos y reglas.

> **Prompt:** "Ejecuta la Fase 8. Escribe los tests E2E de SPEC §8 y luego guíame paso a paso con el despliegue en Vercel y la configuración de Google OAuth en producción."

---

## Fase 2 del producto (después del MVP)
- Web Push y PWA instalable.
- WhatsApp automático o emails transaccionales.
- Lista de espera y pasarela de pago online.
- Varias canchas.

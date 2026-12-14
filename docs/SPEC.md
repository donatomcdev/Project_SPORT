# Especificación funcional — Web App de Reservas · Cancha de Futsal

> Versión 1.0 · 10/12/2026 · Origen: cuestionario de requisitos (Project_SPORT)

## 1. Resumen
Web app responsiva para que los clientes reserven por internet turnos en **una cancha de futsal**, paguen un **adelanto del 20 %** por QR o transferencia y gestionen sus reservas. El personal tiene un panel con el control de lo reservado, lo cancelado y lo cobrado.

**Parámetros regionales:** idioma español, moneda bolivianos (Bs), zona horaria `America/La_Paz` (UTC-4). Dominio: el gratuito de Vercel (`*.vercel.app`).

## 2. Roles y permisos

| Acción | Cliente | Empleado | Admin |
|---|:-:|:-:|:-:|
| Ver disponibilidad e información de la cancha (sin login) | ✔ | ✔ | ✔ |
| Reservar online | ✔ | — | — |
| Ver, cancelar y subir el comprobante de **sus** reservas | ✔ | — | — |
| Ver agenda y todas las reservas | — | ✔ | ✔ |
| Crear reservas manuales (teléfono o WhatsApp) | — | ✔ | ✔ |
| Validar o rechazar comprobantes | — | ✔ | ✔ |
| Registrar cobros en cancha y devoluciones | — | ✔ | ✔ |
| Marcar inasistencias | — | ✔ | ✔ |
| Bloquear y desbloquear clientes | — | ✔ | ✔ |
| Configuración (horarios, bloqueos, tarifas, promociones, reservas fijas, info de la cancha) | — | ✔ | ✔ |
| Reportes de reservas, cancelaciones y ocupación | — | ✔ | ✔ |
| **Reportes de ingresos** | — | ✘ | ✔ |
| **Gestionar empleados (asignar roles)** | — | ✘ | ✔ |

> Decisión tomada: el empleado puede hacer **todo menos ver los reportes de ingresos** y gestionar roles.

## 3. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | El sistema gestiona **una sola cancha**. |
| RN-02 | Los turnos se arman con **bloques de 30 min**, con una **duración mínima de 1 h** (ej.: 1 h, 1 h 30, 2 h). Inicio y fin deben caer en :00 o :30. |
| RN-03 | El **horario de atención es configurable por día de la semana** y cada día puede tener **una o varias franjas** con pausas entre ellas (ej.: 08:00–12:30 y 19:00–23:00, sin atención por la tarde). Un día sin franjas está cerrado. Las franjas de un mismo día no se solapan. Una reserva debe caber completa dentro de **una sola franja**: no puede cruzar una pausa, el cierre ni la medianoche. |
| RN-04 | El personal puede **bloquear períodos** (feriados, mantenimiento, eventos), sea un día completo o una franja. Durante un bloqueo no se puede reservar. |
| RN-05 | **Precio:** cada bloque de 30 min cuesta la mitad de la tarifa por hora vigente. Hay **tarifa diurna** y **tarifa nocturna** (desde `night_starts_at`, por defecto 18:00). |
| RN-06 | **Promociones:** tienen su propio precio por hora y pueden limitarse por fechas, días de la semana y franja horaria. Reemplazan la tarifa normal en los bloques donde aplican; si varias coinciden, gana la más barata. |
| RN-07 | El **precio se fija al reservar** (snapshot). Un cambio posterior de tarifas no altera las reservas existentes. |
| RN-08 | Las reservas online exigen un **adelanto del 20 %** del total, pagado por QR o transferencia; el saldo se paga en la cancha. |
| RN-09 | Al reservar online, la reserva queda **Pendiente** y el cliente tiene **10 minutos** para subir el comprobante. Si no lo hace, se **cancela automáticamente** (motivo: expirada) y el horario se libera. |
| RN-10 | Al **subir el comprobante, la reserva pasa a Confirmada** de inmediato. El personal lo revisa después: si lo **aprueba**, se registra el adelanto como cobrado; si lo **rechaza**, la reserva se anula (motivo: comprobante inválido) y se notifica al cliente. |
| RN-11 | **Anticipación máxima: 30 días** para las reservas online. Las reservas manuales no tienen ese límite. |
| RN-12 | **Cancelación por el cliente:** con **12 h o más** de anticipación no hay penalidad y el adelanto se devuelve. Con **menos de 12 h**, se **retiene el adelanto**. El cliente no puede cancelar un turno que ya comenzó. |
| RN-13 | **Cancelación por el personal:** puede elegir si retiene o no el adelanto. |
| RN-14 | **Estados visibles:** Pendiente, Confirmada y Cancelada. La **inasistencia** es una marca aparte ("No asistió") que el personal registra después de la hora de inicio. |
| RN-15 | Con **3 inasistencias**, la cuenta del cliente se **bloquea automáticamente** y no puede reservar online. El personal puede desbloquearla, y al hacerlo el contador vuelve a 0. |
| RN-16 | **Reservas fijas semanales** (ej.: todos los martes de 20:00 a 21:00). El sistema genera las reservas concretas hasta 30 días hacia adelante, confirmadas y sin adelanto. Si un día ese horario ya está ocupado o bloqueado, se omite ese día. |
| RN-17 | **Reservas manuales:** el personal las crea para clientes registrados o para invitados (nombre y celular). Quedan **Confirmadas** y se puede indicar si el adelanto ya fue pagado. |
| RN-18 | Para reservar online, el cliente debe tener su **celular** en el perfil. |
| RN-19 | Nunca puede haber dos reservas activas (pendientes o confirmadas) que se solapen. Lo garantiza la base de datos. |
| RN-20 | **Pagos en cancha:** el personal registra los cobros del saldo; el total cobrado nunca puede superar el precio. Las devoluciones pendientes se marcan como devueltas al pagarlas. |
| RN-21 | Toda acción sobre una reserva queda registrada en una **bitácora de auditoría** (quién, qué y cuándo). |

## 4. Requisitos funcionales

### 4.1 Autenticación y perfil
- **RF-01** Registro e inicio de sesión con **email y contraseña** (con verificación de email) y con **cuenta de Google**.
- **RF-02** Recuperación de contraseña por email.
- **RF-03** Tras el primer login, si falta el celular, se pide completarlo (RN-18).
- **RF-04** Perfil: editar nombre y celular, cambiar contraseña y ver el contador de inasistencias si es mayor a 0.

### 4.2 Reservas (cliente)
- **RF-05** Ver la disponibilidad en una **tira de días deslizable** (hoy + 30 días) con los **horarios** del día elegido en bloques de 30 min: libre, ocupado o pasado, con el precio por hora y una etiqueta "Promo" o "Nocturno".
- **RF-06** Elegir la hora de inicio y la duración (1 h, 1 h 30, 2 h…). Solo se permiten duraciones con bloques libres consecutivos. Antes de confirmar se muestra un resumen con fecha, hora, total, adelanto y saldo.
- **RF-07** Al confirmar se crea la reserva Pendiente y se muestra la pantalla de pago: **QR de pago**, datos bancarios, monto del adelanto, **cuenta regresiva de 10 min** y el botón para subir el comprobante.
- **RF-08** Subir el comprobante (foto JPG/PNG/WEBP o PDF, máx. 5 MB; en el celular, desde la cámara o la galería).
- **RF-09** "Mis reservas": pestañas **Próximas** e **Historial**, con estado, código, monto pagado y saldo. Permite cancelar (avisando si la cancelación es tardía y se pierde el adelanto) y subir el comprobante si sigue pendiente.

### 4.3 Panel de administración
- **RF-10** **Agenda diaria** (lista por horas, ideal para el celular) y **semanal** (grilla de días × horas) con colores por estado.
- **RF-11** Crear una **reserva manual** desde la agenda: buscar un cliente registrado o ingresar un invitado, e indicar si pagó el adelanto.
- **RF-12** Detalle de una reserva: datos del cliente, botón de **WhatsApp** con un mensaje prearmado, comprobante, bitácora y acciones (cancelar, registrar cobro, marcar inasistencia, marcar devolución).
- **RF-13** **Bandeja de comprobantes por revisar**: lista con imagen ampliable y botones Aprobar o Rechazar (con motivo). Un contador visible en el menú.
- **RF-14** **Clientes**: buscador, historial de cada cliente, inasistencias, bloquear y desbloquear. **Empleados** (solo el admin): asignar o quitar el rol de empleado.
- **RF-15** **Configuración**:
  - Horario de atención por día de la semana, con una o varias franjas por día.
  - Períodos bloqueados (crear, listar y eliminar).
  - Tarifas diurna y nocturna, y la hora de inicio nocturna.
  - Promociones (crear, activar o desactivar).
  - Reservas fijas (crear, pausar o finalizar; genera las reservas al guardar).
  - Información de la cancha: nombre, dirección, mapa, WhatsApp, reglas, fotos, QR de pago y datos bancarios.
  - Parámetros: adelanto %, minutos para expirar, horas de cancelación gratis, umbral de inasistencias, minutos del recordatorio y anticipación máxima.
- **RF-16** **Reportes** con filtro de fechas y agrupación diaria, semanal o mensual:
  - Ingresos (solo el admin): cobrado, adelantos retenidos, devoluciones y neto.
  - Reservas vs. canceladas: totales y desglose por motivo, cancelaciones tardías, inasistencias y horas reservadas.
  - Ocupación: mapa de calor de día de la semana × hora con el % de ocupación.
  - Exportar cada reporte a **Excel** y **PDF**.

### 4.4 Notificaciones
- **RF-17** **Campanita in-app** en tiempo real (Supabase Realtime), con un contador de no leídas y la opción de marcarlas como leídas.
- **RF-18** El **cliente** recibe: confirmación de la reserva, pago validado o rechazado, reserva expirada, reserva cancelada por el personal, **recordatorio antes del turno** (60 minutos por defecto, configurable en minutos en Parámetros), y cuenta bloqueada o desbloqueada.
- **RF-19** El **personal** recibe: nueva reserva, recordatorio de cada reserva confirmada (el mismo tiempo antes que el cliente, también las de invitados), **nuevo comprobante por validar**, cancelación por un cliente y cliente bloqueado.
- **RF-20** **WhatsApp manual:** en el detalle de una reserva, botones que abren `https://wa.me/<celular>?text=<mensaje>` con plantillas (confirmación, recordatorio y rechazo de comprobante). Sin costo, porque lo envía el personal.

## 5. Pantallas

### Públicas
| # | Pantalla | Ruta | Contenido |
|---|---|---|---|
| P1 | Inicio | `/` | Hero con fotos, botón "Reservar", tarifas vigentes, promociones activas y un resumen de la ubicación. |
| P2 | Reglas | `/reglas` | Reglas de la cancha (editables en `settings.rules_text`), política de cancelación e inasistencias, y botón para reservar. Se abre con "Ver reglas" en el Inicio. |
| P3 | Login y registro | `/login`, `/registro` | Email + contraseña, botón "Continuar con Google" y enlace a recuperar la contraseña. |

### Cliente (requiere sesión)
| # | Pantalla | Ruta | Contenido |
|---|---|---|---|
| C1 | Reservar | `/reservar` | Tira de días → horarios → selector de duración → resumen → confirmar. |
| C2 | Pago del adelanto | `/reservar/[id]/pago` | QR, datos bancarios, monto, cuenta regresiva de 10 min y subida del comprobante. |
| C3 | Mis reservas | `/mis-reservas` | Pestañas Próximas / Historial, tarjetas con estado y acciones. |
| C4 | Perfil | `/perfil` | Nombre, celular, contraseña e inasistencias. |
| C5 | Completar perfil | `/perfil/completar` | Se fuerza si falta el celular. |

### Administración (rol staff)
| # | Pantalla | Ruta | Contenido |
|---|---|---|---|
| A1 | Agenda | `/admin` | Selector de día y semana, bloques coloreados, botón "+ Reserva manual" y contador de comprobantes pendientes. |
| A2 | Detalle de reserva | `/admin/reservas/[id]` | Datos, comprobante, bitácora, acciones y WhatsApp. |
| A3 | Comprobantes | `/admin/comprobantes` | Bandeja con aprobar y rechazar. |
| A4 | Clientes | `/admin/clientes` y `/admin/clientes/[id]` | Lista, historial y bloqueo. |
| A5 | Empleados | `/admin/empleados` | Solo el admin. |
| A6 | Configuración | `/admin/configuracion` | Pestañas: Horarios · Bloqueos · Tarifas y promos · Reservas fijas · Cancha · Parámetros. |
| A7 | Reportes | `/admin/reportes` | Pestañas: Ingresos (admin) · Reservas · Ocupación, con exportación. |

**Navegación:** en el celular, una barra inferior (cliente: Reservar · Mis reservas · Perfil; admin: Agenda · Comprobantes · Clientes · Más). En escritorio, un menú lateral en el admin.

## 6. Ciclo de vida de una reserva

```mermaid
stateDiagram-v2
    [*] --> Pendiente: cliente reserva (adelanto > 0)
    [*] --> Confirmada: reserva manual / fija / adelanto 0
    Pendiente --> Confirmada: sube comprobante (≤ 10 min)
    Pendiente --> Cancelada: expira (10 min) / cancela cliente o personal
    Confirmada --> Cancelada: cancela cliente (RN-12) / personal / comprobante rechazado
    Confirmada --> Confirmada: comprobante aprobado · cobro registrado · "No asistió"
    Cancelada --> [*]
```

## 7. Requisitos no funcionales
- **RNF-01 Responsivo** de 360 px a escritorio, con Lighthouse ≥ 90 en Performance y Accesibilidad en móvil.
- **RNF-02 Seguridad:** RLS en todas las tablas, comprobantes en un bucket privado (URLs firmadas de corta duración), rutas admin protegidas en el middleware y en el servidor, y sin secretos en el cliente.
- **RNF-03 Concurrencia:** dos clientes no pueden quedarse con el mismo horario (restricción en la BD) y la UI muestra un mensaje claro si pierde la carrera.
- **RNF-04 Costo cero:** todo dentro de los planes gratuitos (Vercel Hobby y Supabase Free).
- **RNF-05 Accesibilidad:** contraste AA, navegación con teclado, etiquetas en los formularios y estados que no dependen solo del color.
- **RNF-06 Disponibilidad en vivo:** la grilla de horarios se refresca cuando cambia una reserva (Realtime o un refresco al volver a enfocar la página).
- **RNF-07 Auditoría:** la bitácora `booking_events` registra todas las acciones.

## 8. Criterios de aceptación de los flujos críticos
1. **Reserva feliz:** el cliente reserva de 20:00 a 21:00 → ve un total de Bs 80 y un adelanto de Bs 16 (tarifa nocturna de Bs 80/h) → sube el comprobante antes de los 10 min → la reserva queda Confirmada y el personal recibe la notificación.
2. **Expiración:** el cliente reserva y no sube el comprobante → a los 10 min el horario vuelve a estar libre y el cliente recibe el aviso.
3. **Carrera:** dos clientes confirman el mismo horario a la vez → solo uno lo consigue y el otro ve "Ese horario ya fue reservado…".
4. **Cancelación tardía:** el cliente cancela 5 h antes → la app le advierte que pierde el adelanto → la reserva queda Cancelada con el adelanto retenido.
5. **Bloqueo:** el cliente acumula 3 "No asistió" → no puede reservar online → el personal lo desbloquea → puede reservar de nuevo.
6. **Permisos:** el empleado no ve la pestaña Ingresos y la RPC `report_income` le devuelve un error.

## 9. Fuera de alcance (fase 2)
- Notificaciones push del navegador (Web Push) y PWA instalable.
- WhatsApp automático (API oficial, con costo) y emails transaccionales personalizados.
- Pasarela de pago online.
- Varias canchas o sedes.
- Lista de espera para horarios ocupados.

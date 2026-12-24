# 07 — Plan de implementación (por fases)

**Regla:** una fase por sesión de Claude Code. Al terminar: checks en verde, marcar `[x]` aquí, commit y `/clear` antes de la siguiente.
Las fases 0 a 5 entregan lo **P0** (voz + agenda) funcionando de punta a punta. Después vienen ajustes y las P1 (confirmación por WhatsApp y ganancias). **No hay página pública de reservas en el MVP.**

Cómo arrancar cada fase en Claude Code (en modo plan):
> Lee `CLAUDE.md` y la Fase N de `docs/07-plan-de-implementacion.md`. Lee solo los documentos que esa fase menciona. Propón el plan y espera mi OK.

---

## Fase 0 — Setup del monorepo `[ ]`
Leer: `02-arquitectura.md`.

Tareas:
- [ ] `git init` (si no existe), `.gitignore` (node_modules, dist, `.env*` salvo `.env.example`, `supabase/.temp`, `supabase/functions/.env`).
- [ ] `supabase init` en la raíz. En `config.toml`: `[auth.email] enable_confirmations = false`, `[auth] minimum_password_length = 8`, `site_url = "http://localhost:5173"`.
- [ ] `frontend/`: Vite + React + TS (strict), Tailwind v4 con los tokens de `06-frontend.md`, fuentes en `index.html`, ESLint + Prettier, Vitest, alias `@/` → `src/`.
- [ ] Instalar las librerías de la tabla de `02-arquitectura.md` (sin PWA todavía).
- [ ] `shared/lib/supabase.ts` (cliente tipado; los tipos se generan en la Fase 1), `frontend/.env.example`.
- [ ] `README.md` raíz con requisitos (Node 20+, Docker, Supabase CLI, Deno) y comandos.

Hecho cuando: `supabase start` levanta sin errores, `npm run dev` muestra una página con la franja de poste y "Barber App" en Bebas Neue, y `npm run lint`, `npm run build` y `npm test` pasan.

---

## Fase 1 — Esquema, RLS y seed `[ ]`
Leer: `03-modelo-de-datos.md`, `04-contrato-datos.md` §1–2.

Tareas:
- [ ] Migración `init`: extensiones, enums, tablas, checks, índices y los dos constraints de exclusión.
- [ ] Migración `auth_trigger`: `normalize_phone()` y el trigger `on_auth_user_created`.
- [ ] Migración `rls`: activar RLS y crear las políticas de la tabla de `03`.
- [ ] `seed.sql` según `03`, con citas relativas a `current_date`.
- [ ] `supabase/tests/rls.test.sql` (pgTAP): A no ve a B, `anon` no lee tablas, el trigger crea el barbero.
- [ ] Generar `frontend/src/shared/types/database.ts`.

Hecho cuando: `supabase db reset` aplica todo sin errores, `supabase test db` pasa, y en Studio se ven el barbero demo, sus servicios, su horario y las citas.

---

## Fase 2 — Lógica de agenda en SQL `[ ]`
Leer: `05-disponibilidad.md` §A, `04-contrato-datos.md` §2 y §5.

Tareas:
- [ ] Migración `scheduling_functions`: `_working_ranges`, `_compute_slots`, `_slot_rejection`, `available_slots`, `create_appointment`, `reschedule_appointment`, `set_appointment_status`, `search_clients` y `replace_working_hours`.
- [ ] Errores con `raise exception '<CODIGO>' using detail = '<mensaje en español>'`. Traducir `23P01` a `SLOT_TAKEN`.
- [ ] `revoke` de todas las funciones para `public` y `anon`. `grant execute` solo de las del panel a `authenticated` (las `_*` no se exponen).
- [ ] Cada función con un comentario de cabecera (qué hace, reglas) para facilitar el port futuro a NestJS o Spring.
- [ ] Tests pgTAP: `available_slots.test.sql` (los 11 casos), `create_appointment.test.sql` y `status.test.sql`.

Hecho cuando: `supabase test db` pasa completo y regeneraste los tipos.

---

## Fase 3 — Front base: auth, layout y piezas compartidas `[ ]`
Leer: `02-arquitectura.md` (frontend), `06-frontend.md` (tokens, rutas, principios, Login).

Tareas:
- [ ] Router con las rutas de `06` y `RequireAuth`.
- [ ] `AuthProvider` con `onAuthStateChange`. `LoginPage` y `RegisterPage` (react-hook-form + zod).
- [ ] `AppLayout`: franja de poste, `TabBar` y un espacio reservado para `VoiceFab` (botón sin lógica todavía).
- [ ] `shared/ui`: Button, Card, Sheet (bottom sheet accesible: foco, Esc y clic afuera), Tabs, Input, Badge, Toast (con acción "Deshacer"), EmptyState, Spinner y Skeleton.
- [ ] `shared/lib`: `errors.ts` (tabla de `04` §2, con tests), `money.ts`, `dates.ts` (formatos en es-CO y zona del barbero, con tests), `phone.ts`, `intervals.ts` (con tests) y `query-keys.ts`.
- [ ] Hook `useBarber()` (perfil y timezone, cacheado).

Hecho cuando: el login con el usuario demo entra a `/app/hoy` (vacía por ahora), el registro crea una cuenta nueva, cerrar sesión funciona, y los tests y el build pasan.

---

## Fase 4 — Agenda: Hoy y Calendario (P0) `[ ]`
Leer: `05-disponibilidad.md` §B, `06-frontend.md` (Hoy, Calendario, NewAppointmentSheet), `04-contrato-datos.md` §4–5 y §7.

Tareas:
- [ ] `build-agenda.ts` + tests A1–A10.
- [ ] `features/agenda`: `api.ts` (working_hours, appointments con `APPOINTMENT_SELECT`, time_off) y el hook `useAgenda({ from, to })`.
- [ ] Pantalla **Hoy** completa (siguiente cliente, línea de tiempo con libres, acciones con deshacer).
- [ ] **Calendario**: vistas Día, Semana y Mes como describe `06`, con navegación y línea de "ahora".
- [ ] `NewAppointmentSheet` (con `search_clients`, `available_slots`, `create_appointment` y el flujo de fuera de horario).
- [ ] `AppointmentSheet` (detalle, Hecho, No asistió, Cancelar, Mover → `reschedule_appointment`; el botón "Enviar confirmación" queda deshabilitado hasta la Fase 7).
- [ ] `TimeOffSheet` con el aviso de conflictos.
- [ ] Invalidación de queries según `02`.

Hecho cuando, con el seed: Hoy muestra el siguiente cliente y los huecos libres; la semana muestra citas, libres, bloqueos y el almuerzo; agendar tocando un hueco funciona; dos citas cruzadas dan "Ese horario ya no está disponible"; y marcar "Hecho" actualiza "Ganado hoy".

---

## Fase 5 — Reserva por voz (P0) `[ ]`
Leer: `08-reserva-por-voz.md`, `04-contrato-datos.md` §8.

Tareas:
- [ ] Edge Function `voice-interpret` (`index.ts`, `parser.ts`, `postprocess.ts`) + `deno test` de `postprocess`.
- [ ] `supabase/functions/.env.example` con `ANTHROPIC_API_KEY=` y `VOICE_MODEL=claude-haiku-5-5`.
- [ ] Front: `useSpeechRecognition` (con fallback a texto), `VoiceFab`, `VoiceSheet` (todos los estados), `DraftCard`, la confirmación con `create_appointment(p_source: 'VOICE')` y el toast con Deshacer.
- [ ] Caída a `NewAppointmentSheet` prellenado ante 503 o en "Editar".

Hecho cuando (prueba manual en Chrome, con `supabase functions serve`):
- "Agéndame a Andrés mañana a las 4 para barba" → tarjeta correcta → Confirmar → la cita aparece en el calendario con origen VOICE.
- "Carlos a las 11" → pide escoger entre los dos Carlos y marca que falta el servicio.
- Una hora ocupada → muestra con quién y 3 alternativas.
- Sin API key → "La voz no está disponible" y abre el formulario manual.
- En Firefox → aparece el input de texto y el flujo funciona igual.

---

## Fase 6 — Ajustes `[ ]`
Leer: `06-frontend.md` (Ajustes), `04-contrato-datos.md` §4–5.

Tareas: CRUD de servicios, editor de horario con almuerzo (`replace_working_hours`), intervalo de agenda, dirección y nota de confirmación, y perfil.

Hecho cuando: una cuenta nueva puede configurar servicios y horario desde cero y la agenda lo refleja de inmediato.

---

## Fase 7 — Confirmación para compartir por WhatsApp (P1) `[ ]`
Leer: `09-confirmacion-whatsapp.md`, `04-contrato-datos.md` §6, `design/screens/06-confirmacion.png`.

Tareas:
- [ ] `confirmation-text.ts` + tests (los de `09`).
- [ ] `render-confirmation-image.ts` (canvas 1080×1350, esperando las fuentes).
- [ ] `share.ts`: `shareImage` (Web Share API con archivo), `downloadImage` y `whatsappUrl`.
- [ ] `ShareConfirmationSheet` y `ConfirmationPreview`; conectar el botón en `NewAppointmentSheet`, en el éxito de la voz y en `AppointmentSheet`.
- [ ] La vista previa en Ajustes (dirección y nota).

Hecho cuando: en un Android con Chrome, después de agendar se puede mandar la imagen a un chat de WhatsApp en 3 toques; "Enviar texto" abre el chat del cliente con el texto; en el computador "Descargar imagen" baja el PNG; y la imagen se ve como el mockup, con Bebas Neue.

---

## Fase 8 — Ganancias (P1) `[ ]`
Leer: `04-contrato-datos.md` §7, `06-frontend.md` (Ganancias).

Tareas: `summarize.ts` + tests (los de `04` §7) y la pantalla Ganancias.

Hecho cuando: los números coinciden con las citas `DONE` del seed en día, semana y mes.

---

## Fase 9 — PWA, pulido y despliegue `[ ]`
Tareas:
- [ ] `vite-plugin-pwa` e íconos (ver `06`).
- [ ] Revisión de accesibilidad (foco, labels, contraste) y de estados vacíos y de error en todas las pantallas.
- [ ] **Con confirmación de Yaider:** crear el proyecto en Supabase, `supabase link`, `db push`, `functions deploy`, `secrets set`, y desplegar el front en Vercel o Netlify.

Hecho cuando: el barbero instala la app en su celular, agenda por voz y le manda la confirmación a un cliente, en producción.

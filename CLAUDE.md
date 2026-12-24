# Barber App — instrucciones para Claude Code

App web (PWA) para que un barbero deje de agendar citas a mano en las notas del celular. La barbería se llama **Barbería Cabrera**.
- **Solo la usa el barbero** (con login): agenda con huecos libres y ocupados, calendario, **agendar por voz**, **confirmación de la cita para mandar por WhatsApp**, ganancias y ajustes.
- **No hay registro**: existe una sola cuenta, la del barbero, creada de antemano en la base de datos con la clave encriptada. La app solo tiene inicio de sesión.
- En el MVP **no hay página pública** para que el cliente reserve solo.

**Stack del MVP:** Supabase (Postgres + Auth + RLS + funciones SQL + una Edge Function) y React + Vite + TypeScript + Tailwind. **No hay backend propio** (decisión consciente, para validar rápido con el barbero).

El dueño del proyecto es Yaider, desarrollador full stack con foco en backend (NestJS y Spring Boot). Háblale en **español**, claro y directo, y explica los tecnicismos de forma sencilla cuando aparezcan. Más adelante él va a reemplazar Supabase por su propio backend, así que la lógica en SQL debe quedar **limpia, comentada y fácil de portar**.

## Prioridades (lo que pidió el barbero)

1. **P0: agendar con el micrófono** (con confirmación de un toque).
2. **P0: agenda con visibilidad**: ver qué horas están libres y cuáles ocupadas, con qué cliente y qué servicio (día y semana).
3. P1: confirmación para compartir por WhatsApp (imagen + texto) y ganancias.
4. P2: pulido (PWA instalable, bloqueos, búsqueda de clientes).

## Fuente de verdad: OpenSpec

- `openspec/specs/`: cómo se comporta lo que **ya está construido**. Se llena al archivar cada cambio.
- `openspec/changes/<cambio>/`: lo que se está haciendo ahora (propuesta, specs, diseño y tareas).
- `docs/`: **solo material de partida** para redactar las propuestas. Si contradice a `openspec/`, manda `openspec/`. No se actualiza.
- `design/`: mockups de las pantallas (PNG + HTML). `05-reserva-cliente` está fuera del MVP.

### Roadmap (un cambio por fase, en este orden)

El detalle de cada fase está en `docs/07-plan-de-implementacion.md`. Lee solo los docs de la fila actual.

| Hecho | Cambio | Docs que absorbe |
|---|---|---|
| [x] | `fase-0-setup-monorepo` | `02`, `06` (tokens) |
| [x] | `fase-1-esquema-rls-seed` | `03`, `04` §1–2 |
| [x] | `fase-2-logica-agenda-sql` | `05` §A, `04` §2 y §5 |
| [x] | `fase-3-front-base` | `02` (frontend), `04` §2–3, `06` (tokens, rutas, principios, Login; **sin registro**) |
| [x] | `fase-4-agenda` | `05` §B, `04` §4–5 y §7, `06` (Hoy, Calendario, NewAppointmentSheet) |
| [ ] | `fase-5-voz` | `08`, `04` §8 |
| [ ] | `fase-6-ajustes` | `04` §4–5, `06` (Ajustes) |
| [ ] | `fase-7-confirmacion-whatsapp` | `09`, `04` §6 |
| [ ] | `fase-8-ganancias` | `04` §7, `06` (Ganancias) |
| [ ] | `fase-9-pwa-despliegue` | `02` (despliegue), `06` (PWA) |

## Cómo trabajar

1. **Un cambio a la vez**, en el orden del roadmap. No adelantes trabajo de fases futuras.
2. `/opsx:propose <cambio>` genera la propuesta. **Espera el OK de Yaider** antes de escribir código.
3. `/opsx:apply` implementa las tareas. Al terminar, corre los checks que apliquen (`supabase db reset`, `supabase test db`, `npm run lint`, `npm run build`, `npm test`) y confirma que pasan.
4. Con el OK de Yaider, `/opsx:archive` pasa los specs a `openspec/specs/`. Marca `[x]` en el roadmap de aquí y en el de `README.md`, y haz un resumen de 3 a 5 líneas: qué quedó, qué falta, qué decidiste y por qué.
5. Si algo del spec no cuadra o falta, **no improvises**: propón el cambio, espera la aprobación y usa `/opsx:update` **antes** de implementarlo.
6. **Pide confirmación** antes de borrar archivos, renombrar carpetas, agregar dependencias grandes, hacer `git push`, `supabase db push`, `supabase functions deploy` o cualquier cosa contra el proyecto de producción.
7. Commits pequeños, uno por tarea lógica, con Conventional Commits en inglés (`feat(agenda): build free/busy timeline`).

## Reglas técnicas que no se negocian

- **Esquema solo por migraciones SQL** en `supabase/migrations/` (`supabase migration new <nombre>`). Nunca cambios a mano en Studio.
- **RLS activado en todas las tablas.** Cada barbero solo ve lo suyo (`barber_id = auth.uid()`). El rol `anon` no tiene acceso a nada (no hay parte pública en el MVP).
- **Las citas solo se crean y cambian por RPC** (`create_appointment`, `reschedule_appointment`, `set_appointment_status`). `ends_at` y `price` salen del servicio, nunca del front.
- **Constraint de exclusión** contra citas cruzadas (`appointments_no_overlap`). Es la red de seguridad final.
- **Fechas**: `timestamptz` en UTC. En SQL convertir con `AT TIME ZONE barber.timezone`. En el front, `date-fns` + `date-fns-tz`. Zona por defecto `America/Bogota`.
- **Plata**: entero en COP. Se muestra con `Intl.NumberFormat('es-CO')` → `$25.000`.
- **La voz nunca agenda sola**: devuelve un borrador y el barbero confirma con un toque.
- **Secretos**: la `GROQ_API_KEY` (la IA que interpreta la voz) solo vive en los secretos de la Edge Function. La `service_role` key **nunca** va al front ni al repo. `.env` en `.gitignore`, con `.env.example` versionado.
- **TypeScript estricto** en el front y en la Edge Function. Nada de `any` sin justificar.
- Tipos de la BD generados con `supabase gen types typescript --local`. Regenerar después de cada migración.
- Los componentes no llaman a `supabase` directo: componente → hook (React Query) → `<feature>.api.ts` → `shared/lib/supabase.ts`.
- Cada feature del front se organiza en `pages/`, `components/`, `hooks/`, `context/`, `api/` y `lib/` (funciones puras). Solo se crean las carpetas que tengan archivos; nada suelto en la raíz de la feature. Cada test va junto a su archivo.

## Comandos

```bash
supabase start                       # Postgres, Auth, API y Studio locales (requiere Docker)
supabase db reset                    # migraciones + seed desde cero
supabase test db                     # tests pgTAP
supabase gen types typescript --local > frontend/src/shared/types/database.ts
supabase functions serve --env-file supabase/functions/.env
cd supabase/functions/voice-interpret && deno test
cd frontend && npm run dev           # http://localhost:5173
cd frontend && npm test              # vitest
```

Login demo (seed): `demo@barber.app` / `demo12345`.

## Fuera del MVP

Registro de cuentas, página pública de reservas para el cliente, bot de WhatsApp, envío automático de mensajes, recordatorios, pagos, varios barberos en una misma barbería, app nativa y backend propio (eso viene después y lo hace Yaider).

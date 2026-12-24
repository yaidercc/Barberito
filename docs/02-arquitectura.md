# 02 — Arquitectura (Supabase + React)

## Decisión

Para el MVP **no hay backend propio**. Se usa **Supabase**:

| Pieza | Qué resuelve |
|---|---|
| **Postgres** | Datos, constraints, y la lógica que protege los datos (funciones SQL / RPC) |
| **Auth** | Registro y login del barbero (email + contraseña), JWT |
| **RLS** (Row Level Security) | Cada barbero solo ve y toca sus filas: `barber_id = auth.uid()` |
| **API automática** (PostgREST vía `supabase-js`) | CRUD simple sin escribir endpoints |
| **RPC** (funciones de Postgres) | Disponibilidad, crear/mover citas sin cruces, transiciones de estado |
| **Edge Function** (Deno + TypeScript) | Interpretar la voz con Claude (la API key nunca va al navegador) |

**Por qué:** validar rápido con el barbero sin montar ni alojar un servidor. Como por debajo es Postgres estándar, más adelante Yaider puede reemplazar Supabase por su propio backend (NestJS o Spring Boot) **usando la misma base de datos**: la lógica queda en SQL documentado y fácil de portar.

## Regla para decidir dónde va cada lógica

| Tipo de lógica | Dónde | Ejemplo |
|---|---|---|
| Protege la integridad de los datos | **SQL** (función o constraint) | Horas libres, crear cita, transiciones de estado |
| Solo arma una vista para el barbero con sus propios datos | **TypeScript en el front** (función pura con tests) | Agenda de huecos, resumen de ganancias, imagen y texto de confirmación |
| Necesita un secreto o un servicio externo | **Edge Function** | Voz (Claude) |
| CRUD simple de sus propios datos | **`supabase-js` directo con RLS** | Servicios, time-off, perfil |

## Vista general

```
┌──────────────────────────┐   supabase-js (JWT)    ┌───────────────────────────────┐
│ frontend (React PWA)     │ ─────────────────────▶ │ Supabase                      │
│  /app/*   panel          │   .from() / .rpc()     │  Auth · PostgREST · Postgres  │
│  (solo el barbero)       │                        │  RLS · funciones SQL          │
│                          │ ── functions.invoke ─▶ │  Edge Function voice-interpret│──▶ Claude API
└──────────────────────────┘                        └───────────────────────────────┘
```

## Estructura del repo

```
barber-app/
  CLAUDE.md
  README.md
  docs/                         ← esta documentación
  design/                       ← mockups (HTML + PNG)
  supabase/
    config.toml                 ← generado por `supabase init`
    migrations/                 ← SQL versionado (fuente de verdad del esquema)
      20260101000000_init.sql
      20260101000100_rls.sql
      20260101000200_functions.sql
      ...
    functions/
      voice-interpret/
        index.ts
        parser.ts               ← llamada a Claude (tool use)
        postprocess.ts          ← matching de clientes, startsAt, check (puro, con tests)
        postprocess.test.ts     ← `deno test`
    tests/                      ← pgTAP: `supabase test db`
      available_slots.test.sql
      create_appointment.test.sql
      rls.test.sql
    seed.sql                    ← datos demo (se carga con `supabase db reset`)
  frontend/
    ...
  .gitignore
```

## Supabase: desarrollo local

- **Supabase CLI** (`npm i -D supabase` en la raíz, o binario global) + **Docker**. En WSL: Docker Desktop con integración WSL activada, o Docker Engine dentro de WSL.
- `supabase start` levanta todo local (Postgres en 54322, API en 54321, Studio en 54323).
- `supabase db reset` aplica migraciones + `seed.sql` desde cero.
- `supabase migration new <nombre>` crea un archivo SQL vacío para escribir a mano.
- `supabase gen types typescript --local > frontend/src/shared/types/database.ts` genera los tipos de la BD (regenerar tras cada migración).
- `supabase functions serve` corre las Edge Functions local. Secretos en `supabase/functions/.env` (en `.gitignore`).
- `supabase test db` corre los tests pgTAP.
- Para producción: crear proyecto en supabase.com (plan gratis), `supabase link`, `supabase db push`, `supabase functions deploy voice-interpret`, `supabase secrets set ANTHROPIC_API_KEY=...`.

**Las migraciones se escriben en SQL a mano** (no se edita el esquema desde Studio sin pasar por una migración).

## Frontend

### Stack y librerías

| Necesidad | Librería | Por qué |
|---|---|---|
| Base | Vite + React 19 + TypeScript (strict) | Arranque rápido, liviano |
| Backend | `@supabase/supabase-js` v2 | Auth, consultas, RPC, Edge Functions |
| Rutas | `react-router` v7 (`createBrowserRouter`) | Estándar |
| Datos del servidor | `@tanstack/react-query` v5 | Caché, loading, invalidación |
| Formularios | `react-hook-form` + `zod` + `@hookform/resolvers` | Validación tipada |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`) | Tokens del diseño como tema |
| Fechas | `date-fns` + `date-fns-tz` (locale `es`) | Liviano, con zonas |
| PWA | `vite-plugin-pwa` | Manifest, ícono, instalable |
| Íconos | `lucide-react` | Trazo fino, igual que el mockup |
| Tests | `vitest` + `@testing-library/react` | Funciones puras (agenda, ganancias) y hooks clave |

**Sin librería de calendario** (se hace con CSS grid). **Sin librería de gráficas** (barras con divs, como el mockup).

### Estructura (por funcionalidad)

```
frontend/src/
  main.tsx
  app/
    router.tsx               → rutas públicas y privadas
    providers.tsx            → QueryClientProvider, AuthProvider
    AppLayout.tsx            → layout del panel: TabBar + VoiceFab
  features/
    auth/        LoginPage, RegisterPage, AuthProvider (onAuthStateChange), RequireAuth
    agenda/      lib/build-agenda.ts (+ .test.ts), hooks.ts (useAgenda)
    today/       TodayPage, NextClientCard, AgendaRow
    calendar/    CalendarPage, DayView, WeekView, MonthView, NewAppointmentSheet, TimeOffSheet
    voice/       VoiceFab, VoiceSheet, DraftCard, useSpeechRecognition, api.ts
    earnings/    lib/summarize.ts (+ .test.ts), EarningsPage, BarChart, StatTile
    settings/    SettingsPage, ServicesSection, WorkingHoursSection, ConfirmationSettingsSection, ProfileSection
    share/       lib/confirmation-text.ts (+ .test.ts), lib/render-confirmation-image.ts, lib/share.ts, ShareConfirmationSheet, ConfirmationPreview
      (cada feature)
      api.ts               → llamadas a supabase-js de esa feature
      hooks.ts             → useXxx() con React Query
      components/
  shared/
    ui/          Button, Card, Sheet (bottom sheet), Tabs, Input, Badge, TabBar, Toast, EmptyState, Spinner
    lib/         supabase.ts (cliente único), errors.ts, money.ts, dates.ts, phone.ts, intervals.ts, query-keys.ts
    types/       database.ts (generado), domain.ts (tipos de la app)
  styles/
    index.css    → @import "tailwindcss"; @theme { ...tokens }
```

Reglas:
- **Los componentes no llaman a `supabase` directamente.** Usan hooks (`useAgenda(range)`), que usan `api.ts`, que usa `shared/lib/supabase.ts`.
- `shared/lib/errors.ts` traduce errores de Supabase a `AppError { code, message }` (ver §Errores en `04-contrato-datos.md`).
- **Query keys** centralizadas en `shared/lib/query-keys.ts`. Al crear o cambiar una cita se invalidan `agenda`, `appointments`, `slots` y `earnings`.
- La sesión la maneja `supabase.auth` (guarda y refresca el token sola). `RequireAuth` redirige a `/login` si no hay sesión.

### Variables de entorno (`frontend/.env.example`)

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<la anon key que imprime `supabase start`>
```
La anon key es pública por diseño (la seguridad la da RLS). **La `service_role` key nunca va en el front.**

## Despliegue (cuando el MVP funcione local)

- Supabase: proyecto gratis en supabase.com.
- Front: Vercel o Netlify (build de Vite), con las dos variables de entorno.
- El barbero abre `https://<dominio>` en su celular y la instala como app (PWA).

## Camino de salida (futuro, solo referencia)

Cuando Yaider quiera su propio backend:
1. NestJS o Spring Boot se conecta al **mismo Postgres** (cadena de conexión de Supabase).
2. Porta las funciones SQL a services (o las sigue llamando desde el backend).
3. Reemplaza Supabase Auth por su JWT (o valida el JWT de Supabase en su backend mientras migra).
4. El front cambia `api.ts` de cada feature: de `supabase.from/rpc` a `fetch` a su API. Los hooks y componentes no cambian.

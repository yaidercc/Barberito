## Context

`frontend/` y `supabase/` existen, pero están vacías. La máquina tiene Node 22.14, npm 11 y Docker 28; faltan Supabase CLI y Deno. El motivo y el alcance están en `proposal.md`.

La restricción principal es Node: las últimas versiones de `react-router` (8) y `jsdom` (31) piden 22.22 o más.

## Goals / Non-Goals

**Goals:**
- Que alguien clone el repo y lo tenga corriendo siguiendo solo el README.
- Que las versiones queden fijas, para que todos instalen lo mismo.

**Non-Goals:**
- Crear carpetas o archivos vacíos para fases futuras. Cada fase crea los suyos.

## Decisions

### 1. Estructura

```
package.json               ← solo Supabase CLI y sus scripts
supabase/
  config.toml
frontend/
  .env.example
  index.html               ← lang="es", fuentes
  vite.config.ts           ← React, Tailwind, alias @/, Vitest
  tsconfig*.json
  eslint.config.js
  .prettierrc.json  .prettierignore
  src/
    main.tsx
    app/App.tsx            ← página provisional
    app/App.test.tsx
    shared/ui/BarberStripe.tsx
    shared/lib/env.ts      ← lee y valida las variables
    shared/lib/env.test.ts
    shared/lib/supabase.ts ← cliente único
    shared/types/database.ts ← generado
    styles/index.css       ← tokens
```

Sin npm workspaces: hay un solo paquete de JavaScript y cada carpeta se instala por aparte. Agregarlos ahora sería complejidad sin beneficio.

### 2. Supabase CLI como dependencia de la raíz

`npm i -D supabase` y se usa con `npx supabase`. La versión queda en el repo y es igual en cualquier computador. Una instalación global puede cambiar de una máquina a otra.

La CLI 3 genera `config.jsonc`; se convirtió a `config.toml` con `supabase config convert --to toml`, un formato que sigue soportado.

En `config.toml`:

| Clave | Valor | Motivo |
|---|---|---|
| `project_id` | `"barber-app"` | No depende del nombre de la carpeta, que puede cambiar |
| `[auth] site_url` | `"http://localhost:5173"` | Dirección del front local |
| `[auth] minimum_password_length` | `8` | Spec `cuentas` |
| `[auth.email] enable_confirmations` | `false` | Spec `cuentas` |

Servicios locales apagados para ahorrar memoria (cerca de 900 MB): `analytics` (incluye `vector`), `realtime`, `storage` y `local_smtp`, que el MVP no usa, y `edge_runtime`, que se prende en la fase 5. Solo afecta al entorno local.

### 3. Versiones

| Uso | Paquete | Versión |
|---|---|---|
| Base | `vite` / `@vitejs/plugin-react` | 8 / 6 |
| | `react`, `react-dom` | 19 |
| | `typescript` | **6.0** |
| Estilos | `tailwindcss`, `@tailwindcss/vite` | 4 |
| Datos | `@supabase/supabase-js` | 2 |
| | `@tanstack/react-query` | 5 |
| Rutas | `react-router` | **7** |
| Formularios | `react-hook-form`, `zod`, `@hookform/resolvers` | 7, 4, 7 |
| Fechas | `date-fns`, `date-fns-tz` | 4, 3 |
| Íconos | `lucide-react` | 1 |
| Tests | `vitest`, `jsdom` | 5, **29** |
| | `@testing-library/react`, `dom`, `jest-dom` | 16, 10, 8 |
| Calidad | `eslint`, `typescript-eslint` | **10.9**, 8 |
| | `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | 7, 0.5 |
| | `prettier`, `eslint-config-prettier` | 3, 10 |

Las que están en negrita no son la última versión:
- **`react-router` 7:** es la que pide el plan, y la 8 no soporta Node 22.14.
- **`jsdom` 29:** la última que soporta Node 22.14.
- **`eslint` 10.9:** desde la 10.10 usa una caché interna que pide Node 22.18. Se descubrió al implementar.
- **`typescript` 6.0:** `typescript-eslint` todavía no soporta la 7.

Alternativa: actualizar Node y usar todo en su última versión. Se descarta porque ninguna función del MVP lo necesita.

### 4. Tokens de diseño

Van en `@theme` de Tailwind v4 (`src/styles/index.css`), que los convierte en clases como `bg-card` o `text-gold`.

| Token | Valor | Uso |
|---|---|---|
| `--color-ink` | `#121110` | Fondo del menú inferior |
| `--color-bg` | `#1A1918` | Fondo de la app |
| `--color-card` | `#24221F` | Tarjetas |
| `--color-card-2` | `#2E2B27` | Tarjeta resaltada, bordes |
| `--color-line` | `#3A3631` | Separadores, barras inactivas |
| `--color-cream` | `#F3EBDD` | Texto principal |
| `--color-muted` | `#B5AB9C` | Texto secundario |
| `--color-faint` | `#8F877B` | Etiquetas pequeñas |
| `--color-red` | `#D93A2B` | Acción principal, micrófono, servicio |
| `--color-red-ink` | `#B3261E` | Rojo sobre fondo claro |
| `--color-blue` | `#3D7CC9` | Servicio |
| `--color-gold` | `#D4A83A` | Plata, pestaña activa, servicio |
| `--color-green` | `#2E8B57` | Servicio |
| `--color-purple` | `#8E6CC9` | Servicio |
| `--color-ok` | `#6FC48F` | Hecho, libre |
| `--color-warn` | `#E0A030` | Faltan datos |
| `--color-bad` | `#F08A7E` | No asistió, cerrado |
| `--font-display` | `"Bebas Neue", sans-serif` | Títulos, horas, números grandes |
| `--font-sans` | `"Inter", system-ui, sans-serif` | Texto |
| `--font-logo` | `"Rye", serif` | Nombre de la barbería en la confirmación |

La franja es un componente (`BarberStripe`) con `aria-hidden`:
`repeating-linear-gradient(135deg, red 0 12px, cream 12px 24px, blue 24px 36px, cream 36px 48px)`.

Bebas Neue e Inter se cargan desde Google Fonts con `display=swap`. Rye se carga en la fase 7, la primera que la usa.

### 5. Variables de entorno y cliente

- `frontend/.env.example` trae `VITE_SUPABASE_URL=http://127.0.0.1:54321` y `VITE_SUPABASE_ANON_KEY=` vacía. Cada quien lo copia a `.env.local`, que git ignora.
- `env.ts` tiene una función pura que recibe las variables y las valida con zod. Si falta una o la URL no es válida, lanza un error que dice cuál es.
- `supabase.ts` crea el único cliente, tipado con `Database`. La página provisional no lo importa, así que la app abre aunque todavía no haya `.env.local`.
- La clave pública puede aparecer en `supabase start` como *anon* o *publishable*. Ambas son públicas; la protección la da RLS. La *service_role* o *secret* nunca va en el front.

### 6. Tipos de la base de datos desde ya

`database.ts` se genera con la base vacía, en vez de escribir un tipo provisional a mano. En la fase 1 se regenera con el mismo comando y ya trae las tablas. Queda fuera de ESLint y Prettier porque es código generado.

### 7. Scripts

| Dónde | Script | Qué hace |
|---|---|---|
| raíz | `db:start`, `db:stop`, `db:reset`, `db:test` | Atajos de Supabase CLI |
| raíz | `db:types` | Genera `frontend/src/shared/types/database.ts` |
| `frontend/` | `dev`, `build`, `preview` | Vite; `build` también revisa los tipos |
| `frontend/` | `lint`, `format`, `format:check` | ESLint y Prettier |
| `frontend/` | `test`, `test:watch` | Vitest, una vez o en modo continuo |

### 8. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Node 22.13 o superior**, en vez de "Node 20+". `supabase-js` pide Node 22, y ESLint y jsdom piden 22.13.
2. **Tipos generados en la fase 0** y no en la 1 (decisión 6).
3. **Rye** estaba descrita solo para la página pública, que no va en el MVP. Se conserva porque la imagen de confirmación la usa.
4. **Deno** se documenta, pero se instala en la fase 5, la primera que lo necesita.

## Risks / Trade-offs

- [La primera vez, `supabase start` descarga varias imágenes de Docker y puede tardar] → Avisarlo en el README. Las siguientes veces arranca rápido.
- [Google Fonts necesita internet] → `display=swap` y fuentes del sistema como respaldo.
- [Librerías instaladas que todavía no se usan] → No llegan al navegador hasta que algún archivo las importa.
- [`eslint` 10.9 trae una versión de `minimatch` con 2 alertas moderadas de `npm audit`] → Solo se usa al revisar el código, no llega a la app. Se resuelve al subir a Node 22.18 y ESLint 10.17.
- [La plantilla de Vite cambia con el tiempo] → La configuración que manda es la de este documento; lo que sobre de la plantilla se quita.

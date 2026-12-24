# Barber App — guías para construir el MVP con Claude Code

Esta carpeta es el **punto de partida del repo**. Trae las instrucciones (`CLAUDE.md`), la especificación (`docs/`) y los mockups (`design/`). Claude Code la lee y construye el proyecto fase por fase, aquí mismo.

## Qué hay

```
CLAUDE.md                          ← instrucciones que Claude Code lee solo en cada sesión
docs/
  01-producto.md                   ← problema, prioridades (voz + agenda = P0), alcance, flujos
  02-arquitectura.md               ← Supabase + React, estructura, dónde va cada lógica
  03-modelo-de-datos.md            ← tablas, constraints, RLS, seed
  04-contrato-datos.md             ← tablas, RPCs, errores, Edge Function (fuente de verdad)
  05-disponibilidad.md             ← horas libres (SQL) y agenda (TS) con casos de prueba
  06-frontend.md                   ← pantallas, rutas, tokens de diseño
  07-plan-de-implementacion.md     ← las 10 fases con criterios de "hecho"
  08-reserva-por-voz.md            ← el micrófono de punta a punta
  09-confirmacion-whatsapp.md      ← imagen + texto de confirmación para el cliente
design/
  README.md
  screens/*.png, *.html            ← las pantallas + la imagen de confirmación
```

## Requisitos en WSL

- Node 20 o superior.
- Docker (Docker Desktop con integración WSL activada, o Docker Engine dentro de WSL).
- Supabase CLI: `npm i -g supabase`, o `npx supabase` en cada comando.
- Deno (para los tests de la Edge Function): `curl -fsSL https://deno.land/install.sh | sh`.
- Claude Code.
- Para la voz: una API key de Anthropic (console.anthropic.com). Sin ella todo lo demás funciona.

## Cómo arrancar

```bash
# 1. Copiar la carpeta a tu home de WSL (fuera de OneDrive)
cp -r "/mnt/c/Users/yaide/OneDrive/Documentos/02-Courses & College/Projects/barber-app-spec" ~/barber-app
cd ~/barber-app
git init && git add . && git commit -m "docs: initial spec"

# 2. Abrir Claude Code
claude
```

Primer mensaje (en modo plan, con `Shift+Tab`):

> Lee `CLAUDE.md` y la Fase 0 de `docs/07-plan-de-implementacion.md`. Lee solo los documentos que esa fase menciona. Propón el plan y espera mi OK.

## Para gastar menos tokens

- **Una fase por sesión.** Al terminar una fase: revisa, haz commit y usa `/clear` antes de la siguiente.
- Arranca cada fase en **modo plan**: revisas el plan antes de que escriba código, y es más barato corregir un plan que código.
- No le pidas "haz todo el MVP": el plan ya está dividido para que cada sesión lea solo lo que necesita.
- Si una fase se alarga, usa `/compact` en vez de seguir acumulando contexto.

## Orden y prioridades

Fases 0–5 = lo que pidió el barbero: **agendar por voz** y **ver la agenda con huecos libres y ocupados**. Después vienen ajustes, la confirmación por WhatsApp, ganancias y despliegue. La página pública de reservas para el cliente **no** está en el MVP.

## Después (cuando domines NestJS o Spring Boot)

La base de datos es Postgres estándar y la lógica está en funciones SQL documentadas. Puedes montar tu propio backend contra la misma BD y reemplazar Supabase poco a poco. Ver la sección "Camino de salida" de `docs/02-arquitectura.md`.

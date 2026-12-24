<div align="center">

<img src="design/banner.svg" alt="Barber App: la agenda del barbero, sin soltar la máquina" width="100%">

<br>

![Estado](https://img.shields.io/badge/estado-en_desarrollo-D4A83A?style=flat-square)
![React](https://img.shields.io/badge/React_19-1A1918?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-1A1918?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-1A1918?style=flat-square&logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-1A1918?style=flat-square&logo=supabase)
![OpenSpec](https://img.shields.io/badge/specs-OpenSpec-D93A2B?style=flat-square)

**App web instalable para que un barbero agende por voz, vea sus huecos libres y sepa cuánto ganó.**

[El problema](#el-problema) · [Funciones](#funciones) · [Arquitectura](#arquitectura) · [Hecho con IA](#hecho-con-ia-dirigido-por-una-persona) · [Instalación](#instalación) · [Roadmap](#roadmap)

</div>

---

## El problema

Un barbero de barrio recibe las reservas por WhatsApp y las anota en las notas del celular. Cada mensaje lo obliga a parar, y un corte de 20 minutos termina durando 40.

Con Barber App toca el micrófono y dice:

> *"Agéndame a Carlos mañana a las 4 para corte y barba"*

La app entiende la frase, revisa si la hora está libre y le muestra la cita lista. Él confirma con un toque y sigue trabajando.

## Funciones

| | Función | Qué resuelve |
|:-:|---|---|
| 🎙️ | **Agendar por voz** | Crear una cita sin soltar la máquina. Siempre se confirma con un toque |
| 📅 | **Agenda con huecos** | Ver qué horas están libres y cuáles ocupadas, con qué cliente y servicio |
| 💬 | **Confirmación por WhatsApp** | Mandarle al cliente una imagen y un texto con los datos de su cita |
| 💰 | **Ganancias** | Saber cuánto hizo en el día, la semana y el mes |

Estas son las funciones del MVP. El avance de cada una está en el [roadmap](#roadmap).

## Diseño

<table>
  <tr>
    <td align="center"><img src="design/screens/01-hoy.png" alt="Pantalla Hoy, con el siguiente cliente y la agenda del día" width="200"><br><sub><b>Hoy</b></sub></td>
    <td align="center"><img src="design/screens/02-calendario.png" alt="Pantalla Calendario en vista de semana" width="200"><br><sub><b>Calendario</b></sub></td>
    <td align="center"><img src="design/screens/03-ganancias.png" alt="Pantalla Ganancias" width="200"><br><sub><b>Ganancias</b></sub></td>
    <td align="center"><img src="design/screens/06-confirmacion.png" alt="Imagen de confirmación que recibe el cliente" width="200"><br><sub><b>Confirmación</b></sub></td>
  </tr>
</table>

<div align="center"><sub>Mockups del diseño, con datos de ejemplo.</sub></div>

## Arquitectura

```mermaid
flowchart LR
    B([Barbero]) --> F["PWA<br/>React + TypeScript"]
    F -->|"consultas y RPC"| S["Supabase<br/>Auth + API"]
    S --> P[("Postgres<br/>RLS + funciones SQL")]
    F -->|"frase transcrita"| E["Edge Function<br/>voice-interpret"]
    E --> C["Groq API"]
    E --> P
```

- **Cada barbero solo ve lo suyo.** Lo garantiza la base de datos con RLS (seguridad por fila), no el front.
- **Dos citas no se pueden cruzar.** Un constraint de Postgres lo impide, aunque falle todo lo demás.
- **La voz nunca agenda sola.** La IA propone un borrador y el barbero decide.
- **Lista para crecer.** La lógica vive en SQL documentado, pensada para migrar luego a NestJS o Spring Boot.

## Hecho con IA, dirigido por una persona

Este proyecto se desarrolla con **[Claude Code](https://claude.com/claude-code)** bajo la **supervisión total de Yaider**, que define el producto, toma las decisiones de arquitectura y aprueba cada fase. La IA propone y escribe; no decide sola.

Para que eso sea un proceso y no improvisación, se trabaja con **desarrollo guiado por especificaciones** usando **[OpenSpec](https://github.com/Fission-AI/OpenSpec)**: primero se acuerda qué se va a construir y después se escribe el código.

```mermaid
flowchart LR
    A["Propuesta<br/>y specs"] --> B{"Yaider<br/>aprueba"}
    B -->|ajustar| A
    B -->|OK| C["Código<br/>y tests"]
    C --> D{"Yaider<br/>revisa"}
    D -->|corregir| C
    D -->|OK| E["Spec<br/>archivado"]
```

| Práctica | Cómo se aplica |
|---|---|
| **Specs antes que código** | Cada fase empieza con propuesta, specs, diseño y tareas en [`openspec/`](openspec/) |
| **Aprobación humana** | No se escribe código de una fase sin el OK de Yaider |
| **Tests** | pgTAP para la base de datos, Vitest para el front y `deno test` para la voz |
| **Seguridad** | RLS en todas las tablas y ninguna clave secreta en el front ni en el repo |
| **Esquema versionado** | La base de datos solo cambia por migraciones SQL |
| **Historial claro** | Commits pequeños con Conventional Commits |

Las reglas que sigue la IA son públicas y están en [`CLAUDE.md`](CLAUDE.md).

## Instalación

**Necesitas** Node 22.13 o superior y Docker corriendo.

```bash
# 1. Instalar Supabase CLI (queda dentro del proyecto) y levantar la base de datos local
npm ci
npm run db:start

# 2. Instalar el front y crear el archivo de variables
cd frontend
npm ci
cp .env.example .env.local
```

La primera vez, `db:start` descarga varias imágenes de Docker y puede tardar unos minutos.

**3.** Copia la clave `PUBLISHABLE_KEY` que muestra `npx supabase status` y pégala en `VITE_SUPABASE_ANON_KEY`, dentro de `frontend/.env.local`. Nunca uses ahí la clave secreta.

**4.** Desde `frontend/`, ejecuta `npm run dev` y abre <http://localhost:5173>.

**5.** Opcional, para agendar por voz: copia `supabase/functions/.env.example` como `.env`, pega ahí una clave gratis de [Groq](https://console.groq.com/keys) y reinicia Supabase (`npm run db:stop` y `npm run db:start`). El micrófono funciona en Chrome y necesita `localhost` o HTTPS. Sin la clave, todo lo demás funciona igual.

### Datos demo

`npm run db:reset`, en la raíz, recrea la base local y la llena con servicios, horario, clientes y citas alrededor de la fecha actual. Borra lo que hayas agregado.

| Correo | Contraseña |
|---|---|
| `demo@barber.app` | `demo12345` |

La cuenta solo existe en la base local. Los nombres y teléfonos son inventados.

### Comandos

| Dónde | Comando | Qué hace |
|---|---|---|
| Raíz | `npm run db:start` / `db:stop` | Prende o apaga Supabase local |
| Raíz | `npm run db:reset` | Recrea la base de datos y carga los datos demo |
| Raíz | `npm run db:test` | Tests de la base de datos |
| Raíz | `npm run db:types` | Regenera los tipos de TypeScript |
| Raíz | `npm run fn:test` / `fn:check` | Tests, o formato y reglas, de la función de voz |
| Raíz | `npm run fn:eval` | Mide la IA con frases reales. Gasta un tercio del cupo diario de Groq |
| `frontend/` | `npm run dev` | App en modo desarrollo |
| `frontend/` | `npm run build` | Revisa los tipos y compila |
| `frontend/` | `npm test` | Tests del front |
| `frontend/` | `npm run lint` / `format` | Revisa o da formato al código |

El panel de la base de datos (Studio) queda en <http://127.0.0.1:54323>.

## Roadmap

- [x] **Fase 0:** setup del monorepo
- [x] **Fase 1:** esquema, RLS y datos demo
- [x] **Fase 2:** lógica de agenda en SQL
- [x] **Fase 3:** base del front y login
- [x] **Fase 4:** agenda, Hoy y Calendario
- [x] **Fase 5:** reserva por voz
- [ ] **Fase 6:** ajustes
- [ ] **Fase 7:** confirmación por WhatsApp
- [ ] **Fase 8:** ganancias
- [ ] **Fase 9:** PWA y despliegue

## Estructura

```
barber-app/
├── frontend/     App React
├── supabase/     Configuración, migraciones, funciones y tests
├── openspec/     Specs y cambios: la fuente de verdad
├── design/       Mockups de las pantallas
├── docs/         Material de partida para los specs
└── CLAUDE.md     Reglas de trabajo para la IA
```

---

<div align="center">

Diseñado y dirigido por **Yaider** · Construido con Claude Code y OpenSpec

</div>

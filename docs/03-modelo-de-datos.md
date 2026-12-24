# 03 — Modelo de datos (Supabase / PostgreSQL)

Convenciones:
- Esquema `public`. Tablas en plural, columnas en `snake_case`.
- PK `uuid default gen_random_uuid()` (salvo `barbers`, cuyo id es el de `auth.users`).
- Fecha-hora: `timestamptz`. Hora del día: `time`. Día de la semana: `smallint` (ISO 1 = lunes … 7 = domingo).
- Plata: `integer` en COP.
- Todas las tablas hijas llevan `barber_id uuid not null references barbers(id) on delete cascade`.
- **RLS activado en todas las tablas.** Sin política = nadie puede leer.

```
auth.users 1──1 barbers 1──* services
                        1──* working_hours
                        1──* time_off
                        1──* clients
                        1──* appointments *──1 clients
                                          *──1 services
```

## Extensiones (primera migración)

```sql
create extension if not exists btree_gist;  -- constraint anti-cruce de citas
create extension if not exists unaccent;    -- búsqueda de clientes sin tildes (voz)
```

## Enums

```sql
create type appointment_status as enum ('BOOKED','DONE','NO_SHOW','CANCELLED');
create type appointment_source as enum ('PANEL','VOICE','LINK','WHATSAPP');  -- LINK y WHATSAPP quedan reservados para fases futuras
create type service_color      as enum ('red','blue','gold','green','purple');
```

## barbers (perfil del barbero, 1:1 con `auth.users`)

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK, `references auth.users(id) on delete cascade` | = `auth.uid()` |
| name | text not null | 2–100 caracteres (check) |
| shop_name | text not null | 2–100 caracteres |
| timezone | text not null default `'America/Bogota'` | |
| slot_interval_min | smallint not null default 15 | check `in (15,30,60)` |
| address | text null | Dirección de la barbería (máximo 200). Sale en la confirmación si existe |
| confirmation_note | text not null default `'Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.'` | Nota al final de la confirmación (máximo 200) |
| created_at | timestamptz default now() | |

El email vive en `auth.users` (no se duplica).

**Trigger `on_auth_user_created`** (`after insert on auth.users`, función `security definer`): crea la fila en `barbers` con `raw_user_meta_data->>'name'` y `->>'shop_name'`. El front manda `name` y `shop_name` en `options.data` del `signUp`.

## services

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | |
| barber_id | uuid FK | índice |
| name | text not null | 2–80 |
| duration_min | smallint not null | check entre 5 y 480, `% 5 = 0` |
| price | integer not null | check `>= 0` |
| color | service_color not null default `'red'` | |
| is_active | boolean not null default true | "Borrar" = `is_active = false` (hay citas que lo referencian) |
| created_at | timestamptz default now() | |

## working_hours

Un bloque por fila. **El almuerzo son dos bloques el mismo día.**

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | |
| barber_id | uuid FK | índice `(barber_id, weekday)` |
| weekday | smallint not null | check entre 1 y 7 |
| start_time | time not null | |
| end_time | time not null | check `start_time < end_time` |

Constraint para que no se crucen bloques del mismo día:
```sql
alter table working_hours add constraint working_hours_no_overlap
  exclude using gist (barber_id with =, weekday with =,
    tsrange('2000-01-01'::date + start_time, '2000-01-01'::date + end_time, '[)') with &&);
```

## time_off

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | |
| barber_id | uuid FK | índice `(barber_id, starts_at)` |
| starts_at | timestamptz not null | |
| ends_at | timestamptz not null | check `starts_at < ends_at` |
| reason | text null | máximo 200 |
| created_at | timestamptz default now() | |

## clients

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | |
| barber_id | uuid FK | |
| name | text not null | 1–100 |
| phone | text **null** | normalizado `+573001234567`. **Opcional**: un cliente agendado por voz o en persona puede no tener teléfono. Sin teléfono, la confirmación se comparte por el menú del celular en vez de abrir su chat directo |
| created_at | timestamptz default now() | |

Índices:
- `unique (barber_id, phone) where phone is not null` (único **parcial**).
- `(barber_id, lower(name))`.

## appointments

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | |
| barber_id | uuid FK | índice `(barber_id, starts_at)` |
| client_id | uuid not null → clients | `on delete restrict` |
| service_id | uuid not null → services | `on delete restrict` |
| starts_at | timestamptz not null | |
| ends_at | timestamptz not null | = `starts_at + duration_min` **al momento de reservar**. Check `starts_at < ends_at` |
| price | integer not null | **copiado** del servicio al reservar |
| status | appointment_status not null default `'BOOKED'` | |
| source | appointment_source not null default `'PANEL'` | |
| notes | text null | máximo 300 |
| created_at | timestamptz default now() | |

**Estados que ocupan horario:** `BOOKED` y `DONE`. `CANCELLED` y `NO_SHOW` liberan el hueco.

**Constraint anti doble reserva (obligatorio):**
```sql
alter table appointments add constraint appointments_no_overlap
  exclude using gist (barber_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (status in ('BOOKED','DONE'));
```
Si dos personas reservan el mismo hueco al tiempo, Postgres rechaza la segunda con el error `23P01`, que las funciones traducen a `SLOT_TAKEN`.

## RLS (políticas)

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| barbers | `id = auth.uid()` | — (lo hace el trigger) | `id = auth.uid()` (no puede cambiar `id`) | — |
| services | `barber_id = auth.uid()` | ídem (`with check`) | ídem | — (soft delete con update) |
| working_hours | `barber_id = auth.uid()` | — (solo vía RPC `replace_working_hours`) | — | — |
| time_off | `barber_id = auth.uid()` | ídem | ídem | ídem |
| clients | `barber_id = auth.uid()` | ídem | ídem | — |
| appointments | `barber_id = auth.uid()` | — **solo vía RPC** | — **solo vía RPC** | — |

- El rol `anon` **no tiene ninguna política ni permisos de ejecución** (no hay parte pública en el MVP).
- Las citas solo se crean y cambian por RPC para garantizar que `ends_at` y `price` salgan del servicio y que se respeten las transiciones de estado.
- Usar `(select auth.uid())` dentro de las políticas (recomendación de rendimiento de Supabase).

## Migraciones (orden sugerido)

1. `init`: extensiones, enums, tablas, índices, constraints.
2. `auth_trigger`: `normalize_phone()` + trigger `on_auth_user_created`.
3. `rls`: `enable row level security` y las políticas.
4. `functions`: funciones SQL (ver `04-contrato-datos.md` y `05-disponibilidad.md`) con sus `grant execute`.

## Seed (`supabase/seed.sql`)

- Usuario demo en `auth.users` (insert directo con `crypt('demo12345', gen_salt('bf'))`, email confirmado): `demo@barber.app` / `demo12345`. El trigger crea el barbero; después se ajusta `shop_name = 'Barbería Cabrera'` y `address = 'Calle 10 # 43-20, Medellín'`.
- Servicios: Corte (30 min, $25.000, red), Barba (20 min, $15.000, blue), Corte + barba (45 min, $35.000, gold).
- Horario: lunes a sábado de 10:00 a 12:30 y de 13:30 a 19:00.
- 8 clientes, entre ellos "Carlos Gómez" y "Carlos Ruiz" (para probar la desambiguación por voz) y "Andrés Mejía" (para probar la búsqueda sin tildes).
- Citas relativas a `current_date` (para que siempre haya datos "de esta semana"): `DONE` en días pasados, `BOOKED` hoy y en días futuros, y un `NO_SHOW`.

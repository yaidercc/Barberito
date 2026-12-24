-- Esquema inicial: tablas, validaciones e índices.
-- Es SQL estándar de Postgres. Lo único propio de Supabase es la referencia a auth.users.

create extension if not exists btree_gist with schema extensions; -- citas y bloques sin cruces
create extension if not exists unaccent with schema extensions;   -- buscar clientes sin tildes

create type public.appointment_status as enum ('BOOKED', 'DONE', 'NO_SHOW', 'CANCELLED');
-- LINK y WHATSAPP quedan reservados para fases futuras.
create type public.appointment_source as enum ('PANEL', 'VOICE', 'LINK', 'WHATSAPP');
create type public.service_color as enum ('red', 'blue', 'gold', 'green', 'purple');

-- Perfil del barbero, uno por cuenta. El correo vive en auth.users y no se duplica.
create table public.barbers (
  id                uuid primary key references auth.users (id) on delete cascade,
  name              text not null,
  shop_name         text not null,
  timezone          text not null default 'America/Bogota',
  slot_interval_min smallint not null default 15,
  address           text,
  confirmation_note text not null
                    default 'Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.',
  created_at        timestamptz not null default now(),

  constraint barbers_name_length check (char_length(trim(name)) between 2 and 100),
  constraint barbers_shop_name_length check (char_length(trim(shop_name)) between 2 and 100),
  constraint barbers_slot_interval_allowed check (slot_interval_min in (15, 30, 60)),
  constraint barbers_address_length check (char_length(address) <= 200),
  constraint barbers_confirmation_note_length check (char_length(confirmation_note) <= 200)
);

-- Servicios. No se borran: se desactivan, porque hay citas que los usan.
create table public.services (
  id           uuid primary key default gen_random_uuid(),
  barber_id    uuid not null references public.barbers (id) on delete cascade,
  name         text not null,
  duration_min smallint not null default 30, -- promedio, lo ajusta el barbero
  price        integer not null,             -- pesos colombianos, sin decimales
  color        public.service_color not null default 'red',
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),

  constraint services_name_length check (char_length(trim(name)) between 2 and 80),
  constraint services_duration_valid check (duration_min between 5 and 480 and duration_min % 5 = 0),
  constraint services_price_not_negative check (price >= 0),
  -- Permite que las citas apunten a (barbero, servicio). También sirve de índice por barbero.
  constraint services_barber_id_id_key unique (barber_id, id)
);

-- Horario semanal: un bloque por fila. El almuerzo son dos bloques el mismo día.
create table public.working_hours (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  weekday    smallint not null, -- ISO: 1 = lunes ... 7 = domingo
  start_time time not null,     -- hora local del barbero
  end_time   time not null,

  constraint working_hours_weekday_valid check (weekday between 1 and 7),
  constraint working_hours_start_before_end check (start_time < end_time),
  -- La fecha fija solo sirve para convertir las horas en un rango comparable.
  constraint working_hours_no_overlap exclude using gist (
    barber_id with =,
    weekday with =,
    tsrange('2000-01-01'::date + start_time, '2000-01-01'::date + end_time, '[)') with &&
  )
);

create index working_hours_barber_id_weekday_idx on public.working_hours (barber_id, weekday);

-- Bloqueos puntuales ("hoy salgo a las 4"). Pueden caer sobre citas: no las cancelan.
create table public.time_off (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  created_at timestamptz not null default now(),

  constraint time_off_start_before_end check (starts_at < ends_at),
  constraint time_off_reason_length check (char_length(reason) <= 200)
);

create index time_off_barber_id_starts_at_idx on public.time_off (barber_id, starts_at);

-- Clientes. El teléfono es opcional: por voz o en persona puede no saberse.
create table public.clients (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  name       text not null,
  phone      text, -- siempre normalizado: +573001234567
  created_at timestamptz not null default now(),

  constraint clients_name_length check (char_length(trim(name)) between 1 and 100),
  constraint clients_barber_id_id_key unique (barber_id, id)
);

create unique index clients_barber_id_phone_key
  on public.clients (barber_id, phone) where phone is not null;
create index clients_barber_id_name_idx on public.clients (barber_id, lower(name));

-- Citas. ends_at y price se copian del servicio al agendar: si el servicio cambia, la cita no.
create table public.appointments (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  client_id  uuid not null,
  service_id uuid not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  price      integer not null,
  status     public.appointment_status not null default 'BOOKED',
  source     public.appointment_source not null default 'PANEL',
  notes      text,
  created_at timestamptz not null default now(),

  constraint appointments_start_before_end check (starts_at < ends_at),
  constraint appointments_price_not_negative check (price >= 0),
  constraint appointments_notes_length check (char_length(notes) <= 300),

  -- Llaves compuestas: el cliente y el servicio deben ser del mismo barbero que la cita.
  -- Sin "on delete" impiden borrar un cliente o servicio con citas.
  constraint appointments_client_fkey
    foreign key (barber_id, client_id) references public.clients (barber_id, id),
  constraint appointments_service_fkey
    foreign key (barber_id, service_id) references public.services (barber_id, id),

  -- Un barbero no puede tener dos citas activas que se crucen, aunque lleguen al mismo tiempo.
  -- '[)' incluye el inicio y no el fin: dos citas seguidas no se cruzan. Error: 23P01.
  constraint appointments_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('BOOKED', 'DONE'))
);

create index appointments_barber_id_starts_at_idx on public.appointments (barber_id, starts_at);
create index appointments_barber_id_client_id_idx on public.appointments (barber_id, client_id);

-- Datos demo. Solo para la base local: se cargan con `npm run db:reset`.
-- Los datos para entrar están en el README.

-- Cuenta del barbero. El trigger on_auth_user_created crea el perfil.
-- La clave va encriptada con bcrypt: no se puede leer, solo comprobar.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change -- Auth falla si son null
) values (
  '00000000-0000-0000-0000-000000000000', 'de300000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'demo@barber.app',
  '$2a$10$HkeTnRLO7Nb.ex.OivbPkuRlxrSp.wCBGHQ4KzJTIkoUpUG0/WHkO', now(),
  '{"provider":"email","providers":["email"]}',
  '{"name":"Barbero Demo","shop_name":"Barbería Cabrera"}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select id, id::text, 'email',
       jsonb_build_object('sub', id, 'email', email, 'email_verified', true), now(), now(), now()
from auth.users where email = 'demo@barber.app';

update public.barbers set address = 'Calle 10 # 43-20, Medellín'
where id = 'de300000-0000-4000-8000-000000000001';

insert into public.services (barber_id, name, duration_min, price, color) values
  ('de300000-0000-4000-8000-000000000001', 'Corte', 30, 25000, 'red'),
  ('de300000-0000-4000-8000-000000000001', 'Barba', 20, 15000, 'blue'),
  ('de300000-0000-4000-8000-000000000001', 'Corte + barba', 45, 35000, 'gold');

-- Lunes a sábado, con almuerzo de 12:30 a 13:30.
insert into public.working_hours (barber_id, weekday, start_time, end_time)
select 'de300000-0000-4000-8000-000000000001', d, b.start_time, b.end_time
from generate_series(1, 6) d
cross join (values ('10:00'::time, '12:30'::time), ('13:30', '19:00')) b(start_time, end_time);

-- Teléfonos inventados. Los dos Carlos sirven para probar la voz; Andrés, la búsqueda sin tildes.
insert into public.clients (barber_id, name, phone) values
  ('de300000-0000-4000-8000-000000000001', 'Carlos Gómez', '3000000001'),
  ('de300000-0000-4000-8000-000000000001', 'Carlos Ruiz', null),
  ('de300000-0000-4000-8000-000000000001', 'Andrés Mejía', '3000000002'),
  ('de300000-0000-4000-8000-000000000001', 'Juan Pérez', '3000000003'),
  ('de300000-0000-4000-8000-000000000001', 'Sebastián Ruiz', '3000000004'),
  ('de300000-0000-4000-8000-000000000001', 'Mateo López', '3000000005'),
  ('de300000-0000-4000-8000-000000000001', 'Felipe Castaño', null),
  ('de300000-0000-4000-8000-000000000001', 'Julián Ospina', '3000000006');

-- Citas y bloqueo alrededor de hoy. "n" cuenta días de trabajo, sin domingos:
-- -1 es el anterior, 0 es hoy y 1 el siguiente.
with today as (
  -- La fecha en Bogotá: la base está en UTC y desde las 7 p. m. ya va en mañana.
  select (now() at time zone 'America/Bogota')::date as d
),
work_days as (
  select 0 as n, d from today
  union all
  select -row_number() over (order by g desc)::int, g::date
  from today, generate_series(d - 21, d - 1, interval '1 day') g where extract(isodow from g) <> 7
  union all
  select row_number() over (order by g)::int, g::date
  from today, generate_series(d + 1, d + 21, interval '1 day') g where extract(isodow from g) <> 7
),
plan (n, start_time, client, service, status, source) as (
  values
    (-8, '10:00'::time, 'Juan Pérez',     'Corte + barba', 'DONE',      'PANEL'),
    (-8, '15:00',       'Mateo López',    'Corte',         'DONE',      'VOICE'),
    (-7, '11:00',       'Carlos Gómez',   'Corte',         'DONE',      'PANEL'),
    (-6, '14:00',       'Julián Ospina',  'Barba',         'DONE',      'PANEL'),
    (-5, '10:30',       'Andrés Mejía',   'Corte',         'DONE',      'VOICE'),
    (-4, '16:00',       'Sebastián Ruiz', 'Corte + barba', 'DONE',      'PANEL'),
    (-3, '10:00',       'Felipe Castaño', 'Corte',         'DONE',      'PANEL'),
    (-3, '17:00',       'Carlos Ruiz',    'Barba',         'DONE',      'VOICE'),
    (-2, '11:00',       'Mateo López',    'Corte',         'DONE',      'PANEL'),
    (-2, '15:00',       'Julián Ospina',  'Corte',         'NO_SHOW',   'PANEL'),
    (-1, '10:00',       'Carlos Gómez',   'Corte + barba', 'DONE',      'VOICE'),
    (-1, '14:30',       'Andrés Mejía',   'Barba',         'DONE',      'PANEL'),
    (-1, '18:00',       'Juan Pérez',     'Corte',         'DONE',      'PANEL'),
    ( 0, '10:00',       'Carlos Gómez',   'Corte',         'BOOKED',    'PANEL'),
    ( 0, '11:00',       'Andrés Mejía',   'Barba',         'BOOKED',    'VOICE'),
    ( 0, '14:00',       'Juan Pérez',     'Corte + barba', 'BOOKED',    'PANEL'),
    ( 0, '16:00',       'Sebastián Ruiz', 'Corte',         'BOOKED',    'VOICE'),
    ( 0, '18:00',       'Mateo López',    'Corte',         'BOOKED',    'PANEL'),
    ( 1, '10:30',       'Felipe Castaño', 'Corte',         'BOOKED',    'PANEL'),
    ( 1, '15:00',       'Carlos Ruiz',    'Corte + barba', 'BOOKED',    'VOICE'),
    ( 1, '17:00',       'Julián Ospina',  'Corte',         'CANCELLED', 'PANEL'),
    ( 2, '11:00',       'Mateo López',    'Barba',         'BOOKED',    'PANEL'),
    ( 3, '14:00',       'Carlos Gómez',   'Corte',         'BOOKED',    'PANEL'),
    ( 4, '10:00',       'Juan Pérez',     'Corte',         'BOOKED',    'VOICE')
),
new_time_off as (
  insert into public.time_off (barber_id, starts_at, ends_at, reason)
  select 'de300000-0000-4000-8000-000000000001',
         (d + '16:00'::time) at time zone 'America/Bogota',
         (d + '19:00'::time) at time zone 'America/Bogota', 'Cita médica'
  from work_days where n = 2
)
insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price, status, source)
select s.barber_id, c.id, s.id, t.starts_at, t.starts_at + make_interval(mins => s.duration_min), s.price,
       p.status::public.appointment_status, p.source::public.appointment_source
from plan p
join work_days w on w.n = p.n
join public.services s on s.name = p.service
join public.clients c on c.name = p.client and c.barber_id = s.barber_id
cross join lateral (select (w.d + p.start_time) at time zone 'America/Bogota' as starts_at) t
where s.barber_id = 'de300000-0000-4000-8000-000000000001';

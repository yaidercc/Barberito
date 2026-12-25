-- Specs clientes y horario: búsqueda y guardar el horario semanal.
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- Dos barberos. A trabaja los lunes de 10:00 a 12:30 y de 13:30 a 19:00.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"name":"Barbero A","shop_name":"Barbería A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"name":"Barbero B","shop_name":"Barbería B"}');
insert into public.working_hours (barber_id, weekday, start_time, end_time) values
  ('00000000-0000-0000-0000-00000000000a', 1, '10:00', '12:30'),
  ('00000000-0000-0000-0000-00000000000a', 1, '13:30', '19:00');
insert into public.services (id, barber_id, name, duration_min, price, is_active) values
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Corte', 30, 25000, true),
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'Corte + barba', 45, 35000, true),
  ('50000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', 'Viejo', 30, 10000, false),
  ('50000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Corte', 30, 20000, true);
insert into public.clients (id, barber_id, name, phone) values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Carlos Gómez', '3001234567'),
  ('c0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Andrés Mejía', '3001234567');
insert into public.clients (id, barber_id, name, phone) values
  ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'Carlos Ruiz', null),
  ('c0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', 'Ángela Peña', '3109998877');
-- Carlos Gómez: 2 DONE, 1 BOOKED y 1 CANCELLED. Carlos Ruiz: 1 DONE más reciente.
insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price, status)
  select '00000000-0000-0000-0000-00000000000a', ('c0000000-0000-0000-0000-00000000000' || c)::uuid,
         '50000000-0000-0000-0000-000000000001', d::timestamptz, d::timestamptz + interval '30 minutes', 25000, s::public.appointment_status
  from (values (1, '2026-01-05 15:00+00', 'DONE'), (1, '2026-01-12 15:00+00', 'DONE'), (1, '2030-01-07 15:00+00', 'BOOKED'),
               (1, '2026-03-02 15:00+00', 'CANCELLED'), (2, '2026-02-02 15:00+00', 'DONE')) t(c, d, s);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

-- Buscar
create function pg_temp.found(q text) returns text[] language sql as $$
  select coalesce(array_agg(s.name order by n), '{}') from public.search_clients(q) with ordinality s(id, name, phone, c, l, n) $$;
select is(pg_temp.found('angela pena'), '{Ángela Peña}', 'sin tildes');
select is(pg_temp.found('GÓMEZ'), '{Carlos Gómez}', 'sin importar mayúsculas');
select is(pg_temp.found(' carlos '), '{Carlos Ruiz,Carlos Gómez}', 'los dos Carlos, primero el de visita más reciente');
select is(pg_temp.found('300 123'), '{Carlos Gómez}', 'por parte del teléfono');
select is(pg_temp.found('+57 310'), '{Ángela Peña}', 'por teléfono con indicativo');
select is(pg_temp.found(''), '{Carlos Ruiz,Carlos Gómez,Ángela Peña}', 'vacía: recientes primero y luego sin visitas');
select is(pg_temp.found(null), pg_temp.found(''), 'null es igual a vacía');
select is(pg_temp.found(q), '{}', format('%L no es un comodín', q)) from unnest(array['%', '_']) q;
select is(pg_temp.found('carlos 300'), '{}', 'con letras no busca en el teléfono');
select is(pg_temp.found('mejia'), '{}', 'no muestra clientes de otro barbero');
select results_eq($$select phone, appointments_count, last_visit_at from public.search_clients('gomez')$$,
  $$values ('+573001234567', 3, '2026-01-12 15:00+00'::timestamptz)$$, 'cuenta las no canceladas y da la última DONE');
select lives_ok($$insert into public.clients (barber_id, name)
  select '00000000-0000-0000-0000-00000000000a', 'Cliente ' || n from generate_series(1, 25) n$$, 'más de 20 clientes');
select is(cardinality(pg_temp.found('')), 20, 'máximo 20 resultados');

-- Guardar el horario
create function pg_temp.hours() returns text language sql as $$
  select coalesce(string_agg(format('%s %s-%s', weekday, to_char(start_time, 'HH24:MI'), to_char(end_time, 'HH24:MI')), ', '
    order by weekday, start_time), 'cerrado') from public.working_hours $$;
select throws_ok(format('select * from public.replace_working_hours(%L)', b), 'P0001', 'VALIDATION_ERROR', 'rechaza: ' || why)
  from (values
    ('[{"weekday":2,"start_time":"10:00","end_time":"12:00"},{"weekday":2,"start_time":"11:00","end_time":"13:00"}]', 'bloques cruzados'),
    ('[{"weekday":2,"start_time":"14:00","end_time":"10:00"}]', 'bloque al revés'),
    ('[{"weekday":2,"start_time":"10:03","end_time":"12:00"}]', '10:03'),
    ('[{"weekday":2,"start_time":"10:00:30","end_time":"12:00"}]', 'con segundos'),
    ('[{"weekday":8,"start_time":"10:00","end_time":"12:00"}]', 'día 8'),
    ('[{"weekday":2,"start_time":"10:00"}]', 'faltan datos'),
    ('[{"weekday":2,"start_time":"diez","end_time":"12:00"}]', 'hora mal escrita'),
    ('{"weekday":2}', 'no es una lista'),
    ('[1]', 'lista sin bloques'),
    (null, 'null')) t(b, why);
select is(pg_temp.hours(), '1 10:00-12:30, 1 13:30-19:00', 'un rechazo conserva el horario anterior');
select results_eq($$select weekday::int, start_time from public.replace_working_hours((
    select jsonb_agg(jsonb_build_object('weekday', d, 'start_time', '09:00', 'end_time', '18:00') order by d desc) from generate_series(1, 5) d))$$,
  $$select d, '09:00'::time from generate_series(1, 5) d$$, 'guarda lunes a viernes y lo devuelve en orden');
select is(pg_temp.hours(), '1 09:00-18:00, 2 09:00-18:00, 3 09:00-18:00, 4 09:00-18:00, 5 09:00-18:00', 'reemplaza todo lo anterior');
select results_eq($$select end_time from public.replace_working_hours('[{"weekday":1,"start_time":"14:00","end_time":"24:00"}]')$$,
  $$values ('24:00'::time)$$, 'acepta cerrar a medianoche');
select is_empty($$select * from public.replace_working_hours('[]')$$, 'sin bloques cierra toda la semana');
select is((select count(*)::int from public.appointments), 5, 'las citas no cambian');

reset role;
insert into public.working_hours (barber_id, weekday, start_time, end_time) values ('00000000-0000-0000-0000-00000000000b', 1, '08:00', '12:00');
set local role authenticated;
select is_empty($$select * from public.replace_working_hours('[]')$$, 'A vuelve a guardar su horario');
reset role;
select is((select count(*)::int from public.working_hours where barber_id = '00000000-0000-0000-0000-00000000000b'), 1,
  'el horario de B sigue igual');

select * from finish();
rollback;

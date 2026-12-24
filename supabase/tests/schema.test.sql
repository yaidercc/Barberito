-- Specs servicios, horario, citas y perfil (cuentas): validaciones y cruces.
begin;
create extension if not exists pgtap with schema extensions;
select plan(45);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"name":"Barbero A","shop_name":"Barbería A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"name":"Barbero B","shop_name":"Barbería B"}');

-- Atajos para no repetir datos en cada caso. pg_temp: desaparecen al terminar.
create function pg_temp.a() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000a'::uuid $$;
create function pg_temp.b() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000b'::uuid $$;

-- Perfil -------------------------------------------------------------------
select throws_ok($$update public.barbers set slot_interval_min = 20 where id = pg_temp.a()$$,
  '23514', null, 'intervalo de 20 minutos rechazado');
select lives_ok($$update public.barbers set slot_interval_min = 60 where id = pg_temp.a()$$,
  'intervalo de 60 minutos aceptado');
select throws_ok($$update public.barbers set address = repeat('x', 201) where id = pg_temp.a()$$,
  '23514', null, 'dirección de 201 caracteres rechazada');
select throws_ok($$update public.barbers set confirmation_note = repeat('x', 201) where id = pg_temp.a()$$,
  '23514', null, 'nota de 201 caracteres rechazada');
select throws_ok($$update public.barbers set name = ' J ' where id = pg_temp.a()$$,
  '23514', null, 'los espacios no cuentan para el largo del nombre');

-- Servicios ----------------------------------------------------------------
insert into public.services (id, barber_id, name, price) values
  ('50000000-0000-0000-0000-00000000000a', pg_temp.a(), 'Corte', 25000),
  ('50000000-0000-0000-0000-00000000000b', pg_temp.b(), 'Corte', 20000);
select results_eq(
  $$select duration_min::int, color::text, is_active from public.services where barber_id = pg_temp.a()$$,
  $$values (30, 'red', true)$$, 'servicio nuevo: 30 minutos, rojo y activo');
select throws_ok(format($$insert into public.services (barber_id, name, price, duration_min)
  values (pg_temp.a(), 'Malo', 1000, %s)$$, d), '23514', null, format('duración de %s minutos rechazada', d))
  from unnest(array[0, 32, 485]) d;
select lives_ok(format($$insert into public.services (barber_id, name, price, duration_min)
  values (pg_temp.a(), 'Límite', 0, %s)$$, d), format('duración de %s minutos aceptada', d))
  from unnest(array[5, 480]) d;
select throws_ok($$insert into public.services (barber_id, name, price) values (pg_temp.a(), 'Malo', -1)$$,
  '23514', null, 'precio negativo rechazado');
select throws_ok($$insert into public.services (barber_id, name, price) values (pg_temp.a(), 'X', 1000)$$,
  '23514', null, 'nombre de 1 carácter rechazado');
select throws_ok($$insert into public.services (barber_id, name, price) values (pg_temp.a(), repeat('x', 81), 1000)$$,
  '23514', null, 'nombre de 81 caracteres rechazado');
select throws_ok($$insert into public.services (barber_id, name, price, color) values (pg_temp.a(), 'Malo', 1000, 'pink')$$,
  '22P02', null, 'color desconocido rechazado');

-- Horario ------------------------------------------------------------------
select lives_ok($$insert into public.working_hours (barber_id, weekday, start_time, end_time) values
  (pg_temp.a(), 1, '10:00', '12:30'), (pg_temp.a(), 1, '13:30', '19:00')$$, 'día con almuerzo');
select lives_ok($$insert into public.working_hours (barber_id, weekday, start_time, end_time) values
  (pg_temp.a(), 2, '10:00', '12:00'), (pg_temp.a(), 2, '12:00', '14:00')$$, 'bloques que se tocan');
select throws_ok($$insert into public.working_hours (barber_id, weekday, start_time, end_time)
  values (pg_temp.a(), 1, '12:00', '14:00')$$, '23P01', null, 'bloques que se cruzan rechazados');
select lives_ok($$insert into public.working_hours (barber_id, weekday, start_time, end_time)
  values (pg_temp.b(), 1, '12:00', '14:00')$$, 'otro barbero puede trabajar a la misma hora');
select throws_ok($$insert into public.working_hours (barber_id, weekday, start_time, end_time)
  values (pg_temp.a(), 3, '14:00', '10:00')$$, '23514', null, 'bloque al revés rechazado');
select throws_ok(format($$insert into public.working_hours (barber_id, weekday, start_time, end_time)
  values (pg_temp.a(), %s, '10:00', '12:00')$$, d), '23514', null, format('día %s rechazado', d))
  from unnest(array[0, 8]) d;

-- Citas --------------------------------------------------------------------
insert into public.clients (id, barber_id, name) values
  ('c0000000-0000-0000-0000-00000000000a', pg_temp.a(), 'Carlos'),
  ('c0000000-0000-0000-0000-00000000000b', pg_temp.b(), 'Andrés');
select lives_ok($$insert into public.clients (barber_id, name) values (pg_temp.a(), 'Carlos')$$,
  'dos clientes con el mismo nombre y sin teléfono');
select throws_ok($$insert into public.clients (barber_id, name) values (pg_temp.a(), '  ')$$,
  '23514', null, 'cliente sin nombre rechazado');

-- Inserta una cita del barbero A el 4 de enero de 2027 (hora UTC).
create function pg_temp.book(p_from time, p_to time, p_status public.appointment_status default 'BOOKED')
returns void language sql as $$
  insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price, status)
  values (pg_temp.a(), 'c0000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-00000000000a',
          ('2027-01-04'::date + p_from) at time zone 'UTC', ('2027-01-04'::date + p_to) at time zone 'UTC',
          25000, p_status)
$$;

select lives_ok($$select pg_temp.book('15:00', '15:30')$$, 'primera cita');
select results_eq($$select status::text, source::text from public.appointments where barber_id = pg_temp.a()$$,
  $$values ('BOOKED', 'PANEL')$$, 'una cita nueva queda BOOKED y PANEL');
select throws_ok($$select pg_temp.book('15:15', '15:45')$$, '23P01', null, 'cita cruzada rechazada');
select throws_ok($$select pg_temp.book('15:15', '15:45', 'DONE')$$, '23P01', null, 'DONE también ocupa horario');
select lives_ok($$select pg_temp.book('15:30', '16:00')$$, 'citas seguidas aceptadas');
select lives_ok($$select pg_temp.book('15:00', '15:30', 'CANCELLED')$$, 'CANCELLED no ocupa horario');
select lives_ok($$select pg_temp.book('15:00', '15:30', 'NO_SHOW')$$, 'NO_SHOW no ocupa horario');
select throws_ok($$update public.appointments set status = 'BOOKED' where status = 'CANCELLED' and barber_id = pg_temp.a()$$,
  '23P01', null, 'no se reactiva una cita sobre un hueco ocupado');
select throws_ok($$select pg_temp.book('18:00', '17:00')$$, '23514', null, 'cita al revés rechazada');
select lives_ok($$insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price)
  values (pg_temp.b(), 'c0000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-00000000000b',
          '2027-01-04 15:00+00', '2027-01-04 15:30+00', 20000)$$, 'otro barbero a la misma hora');

-- Liberar el hueco permite ocuparlo de nuevo.
select lives_ok($$update public.appointments set status = 'NO_SHOW'
  where barber_id = pg_temp.a() and starts_at = '2027-01-04 15:00+00' and status = 'BOOKED'$$, 'se libera el hueco');
select lives_ok($$select pg_temp.book('15:00', '15:30')$$, 'el hueco liberado se puede ocupar');

select throws_ok($$insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price)
  values (pg_temp.a(), 'c0000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-00000000000a',
          '2027-01-05 15:00+00', '2027-01-05 15:30+00', 1)$$, '23503', null, 'cliente de otro barbero rechazado');
select throws_ok($$insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price)
  values (pg_temp.a(), 'c0000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-00000000000b',
          '2027-01-05 15:00+00', '2027-01-05 15:30+00', 1)$$, '23503', null, 'servicio de otro barbero rechazado');
select throws_ok($$update public.appointments set notes = repeat('x', 301)$$, '23514', null, 'notas de 301 caracteres rechazadas');
select throws_ok($$update public.appointments set price = -1$$, '23514', null, 'precio negativo en una cita rechazado');

-- El servicio cambia, la cita no.
update public.services set price = 30000, duration_min = 40, is_active = false
  where id = '50000000-0000-0000-0000-00000000000a';
select results_eq($$select distinct price, ends_at - starts_at from public.appointments where barber_id = pg_temp.a()$$,
  $$values (25000, interval '30 minutes')$$, 'cambiar o desactivar un servicio no toca sus citas');

-- Bloqueos -----------------------------------------------------------------
select lives_ok($$insert into public.time_off (barber_id, starts_at, ends_at, reason)
  values (pg_temp.a(), '2027-01-04 14:00+00', '2027-01-04 20:00+00', 'Cita médica')$$, 'bloqueo sobre una cita aceptado');
select throws_ok($$insert into public.time_off (barber_id, starts_at, ends_at)
  values (pg_temp.a(), '2027-01-04 20:00+00', '2027-01-04 14:00+00')$$, '23514', null, 'bloqueo al revés rechazado');

-- Borrados -----------------------------------------------------------------
select throws_ok($$delete from public.clients where id = 'c0000000-0000-0000-0000-00000000000a'$$,
  '23503', null, 'no se borra un cliente con citas');
select throws_ok($$delete from public.services where id = '50000000-0000-0000-0000-00000000000a'$$,
  '23503', null, 'no se borra un servicio con citas');

select * from finish();
rollback;

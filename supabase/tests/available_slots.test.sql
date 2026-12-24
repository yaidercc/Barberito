-- Spec disponibilidad: horas libres. Lunes 2026-11-16, en hora de Bogotá.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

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

-- Horas libres como texto local ("10:00"), con un momento fijo para no depender del reloj.
create function pg_temp.slots(p_duration int, p_not_before timestamptz default '2026-11-01 00:00-05',
  p_exclude uuid default null, p_date date default '2026-11-16') returns text[] language sql as $$
  select coalesce(array_agg(to_char(starts_at at time zone 'America/Bogota', 'HH24:MI') order by starts_at), '{}')
  from public._compute_slots('00000000-0000-0000-0000-00000000000a', p_date, p_duration, p_not_before, p_exclude)
$$;
create function pg_temp.book(p_id uuid, p_from text, p_to text) returns void language sql as $$
  insert into public.appointments (id, barber_id, client_id, service_id, starts_at, ends_at, price)
  values (p_id, '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
          '50000000-0000-0000-0000-000000000001', ('2026-11-16 ' || p_from || '-05')::timestamptz,
          ('2026-11-16 ' || p_to || '-05')::timestamptz, 25000)
$$;

-- Día sin citas
select is((pg_temp.slots(30))[1], '10:00', '30 min: la primera es 10:00');
select ok(pg_temp.slots(30) @> '{12:00,13:30}' and not pg_temp.slots(30) && '{12:15,12:30,13:00,13:15}',
  '30 min: la última de la mañana es 12:00 y la tarde empieza 13:30');
select is((pg_temp.slots(30))[array_upper(pg_temp.slots(30), 1)], '18:30', '30 min: la última es 18:30');
select is(cardinality(pg_temp.slots(30)), 9 + 21, '30 min: 9 horas en la mañana y 21 en la tarde');
select results_eq($$select starts_at, ends_at from public._compute_slots('00000000-0000-0000-0000-00000000000a',
    '2026-11-16', 30, '2026-11-01') limit 1$$,
  $$values ('2026-11-16 15:00+00'::timestamptz, '2026-11-16 15:30+00'::timestamptz)$$, '10:00 en Bogotá es 15:00 UTC');
select ok(pg_temp.slots(45) @> '{11:45}' and not pg_temp.slots(45) && '{12:00}', '45 min: la última de la mañana es 11:45');
select is(pg_temp.slots(30, p_date => '2026-11-15'), '{}', 'domingo cerrado');
select is(pg_temp.slots(400), '{}', 'un servicio que no cabe en ningún bloque no tiene horas');

-- Intervalo de 30 minutos
update public.barbers set slot_interval_min = 30 where id = '00000000-0000-0000-0000-00000000000a';
select is((pg_temp.slots(30))[1:6], '{10:00,10:30,11:00,11:30,12:00,13:30}', 'intervalo de 30 minutos');
update public.barbers set slot_interval_min = 15 where id = '00000000-0000-0000-0000-00000000000a';

-- Citas
select pg_temp.book('a0000000-0000-0000-0000-000000000001', '11:00', '11:30');
select ok(not pg_temp.slots(30) && '{10:45,11:00,11:15}', 'una cita quita las horas que se cruzan');
select ok(pg_temp.slots(30) @> '{10:30,11:30}', 'los bordes de una cita quedan libres');
select ok(pg_temp.slots(30, p_exclude => 'a0000000-0000-0000-0000-000000000001') @> '{10:45,11:00,11:15}',
  'al mover una cita, no choca consigo misma');
update public.appointments set status = 'DONE';
select ok(not pg_temp.slots(30) && '{11:00}', 'una cita DONE también ocupa');
update public.appointments set status = 'CANCELLED';
select ok(pg_temp.slots(30) @> '{11:00}', 'una cita cancelada no ocupa');
update public.appointments set status = 'NO_SHOW';
select ok(pg_temp.slots(30) @> '{11:00}', 'una cita NO_SHOW no ocupa');
delete from public.appointments;
select pg_temp.book('a0000000-0000-0000-0000-000000000002', '20:00', '20:30');
select is(cardinality(pg_temp.slots(30)), 30, 'una cita fuera de horario no cambia nada');

-- Bloqueos
insert into public.time_off (barber_id, starts_at, ends_at)
values ('00000000-0000-0000-0000-00000000000a', '2026-11-16 15:00-05', '2026-11-16 17:00-05');
select ok(pg_temp.slots(30) @> '{14:30,17:00}', 'los bordes de un bloqueo quedan libres');
select ok(not exists (select 1 from unnest(pg_temp.slots(30)) s where s between '14:45' and '16:45'),
  'un bloqueo quita las horas que se cruzan');
update public.time_off set starts_at = '2026-11-16 00:00-05', ends_at = '2026-11-17 00:00-05';
select is(pg_temp.slots(30), '{}', 'un bloqueo de todo el día no deja horas');
delete from public.time_off;

-- Horas pasadas
select is((pg_temp.slots(30, '2026-11-16 14:07-05'))[1], '14:15', 'a las 14:07 la primera es 14:15');
select is(pg_temp.slots(30, '2026-11-17 08:00-05'), '{}', 'un día pasado no tiene horas');

-- Bloques seguidos
insert into public.working_hours (barber_id, weekday, start_time, end_time) values
  ('00000000-0000-0000-0000-00000000000a', 2, '10:00', '12:00'),
  ('00000000-0000-0000-0000-00000000000a', 2, '12:00', '14:00');
select ok(pg_temp.slots(30, p_date => '2026-11-17') @> '{11:45,12:00}', 'dos bloques seguidos son uno solo');

-- Función pública, como el barbero A
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*)::int from public.available_slots('50000000-0000-0000-0000-000000000001', '2030-01-07')), 30,
  'available_slots usa la duración del servicio');
select is((select count(*)::int from public.available_slots('50000000-0000-0000-0000-000000000002', '2030-01-07')), 28,
  'available_slots con un servicio de 45 minutos');
select is_empty($$select * from public.available_slots('50000000-0000-0000-0000-000000000001', '2020-01-06')$$,
  'available_slots no ofrece horas pasadas');
select throws_ok(format('select * from public.available_slots(%L, %L)', id, '2030-01-07'), 'P0001', 'SERVICE_INACTIVE',
  'SERVICE_INACTIVE: ' || why)
  from (values ('50000000-0000-0000-0000-000000000003', 'desactivado'), ('50000000-0000-0000-0000-00000000000b', 'de otro barbero'),
               ('50000000-0000-0000-0000-0000000000ff', 'inexistente')) t(id, why);
select throws_ok($$select public._compute_slots('00000000-0000-0000-0000-00000000000b', '2030-01-07', 30, now())$$,
  '42501', null, 'la app no puede llamar funciones internas');

-- Mover una cita: conserva su duración aunque el servicio haya cambiado o esté desactivado
reset role;
insert into public.appointments (id, barber_id, client_id, service_id, starts_at, ends_at, price) values
  ('a0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001', '2030-01-07 11:00-05', '2030-01-07 11:30-05', 25000),
  ('a0000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000003', '2030-01-14 11:00-05', '2030-01-14 11:30-05', 10000),
  ('a0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000b',
   '50000000-0000-0000-0000-00000000000b', '2030-01-07 11:00-05', '2030-01-07 11:30-05', 20000);
update public.services set duration_min = 60 where id = '50000000-0000-0000-0000-000000000001';
create function pg_temp.moving(p_service text, p_appointment text, p_date date default '2030-01-07') returns text language sql as $$
  select format('%s de %s min', count(*), min(extract(epoch from ends_at - starts_at) / 60)::int)
  from public.available_slots(p_service::uuid, p_date, p_appointment::uuid) $$;
set local role authenticated;
select is(pg_temp.moving('50000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003'), '30 de 30 min',
  'mover: usa la duración de la cita y su propia hora cuenta como libre');
select is(pg_temp.moving('50000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003'), '28 de 45 min',
  'mover a otro servicio: usa la duración del nuevo');
select is(pg_temp.moving('50000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000004', '2030-01-14'), '30 de 30 min',
  'mover una cita de un servicio desactivado');
select throws_ok($$select pg_temp.moving('50000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003')$$,
  'P0001', 'SERVICE_INACTIVE', 'mover a otro servicio que está desactivado');
select ok(pg_temp.moving('50000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-00000000000b') like '% de 60 min',
  'una cita de otro barbero no cambia la duración');
select throws_ok($$select pg_temp.moving('50000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-00000000000b')$$,
  'P0001', 'SERVICE_INACTIVE', 'ni permite consultar un servicio ajeno');

select * from finish();
rollback;

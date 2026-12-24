-- Specs citas y clientes: agendar, rechazos y cliente al agendar. Lunes 2030-01-07.
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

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
insert into public.time_off (barber_id, starts_at, ends_at)
values ('00000000-0000-0000-0000-00000000000a', '2030-01-07 17:00-05', '2030-01-07 18:00-05');

-- Agenda un corte para el cliente 1, salvo que se indique otra cosa.
create function pg_temp.book(p_at text, p_service text default '50000000-0000-0000-0000-000000000001', p_outside boolean default false)
returns public.appointments language sql as $$
  select public.create_appointment(p_service::uuid, ('2030-01-07 ' || p_at || '-05')::timestamptz,
    p_client_id => 'c0000000-0000-0000-0000-000000000001', p_allow_outside_hours => p_outside)
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

-- Agendar
select results_eq(
  $$select barber_id, starts_at, ends_at, price, status::text, source::text, notes from public.create_appointment(
      '50000000-0000-0000-0000-000000000002', '2030-01-07 16:00:42-05',
      p_client_id => 'c0000000-0000-0000-0000-000000000001', p_notes => ' Degradado ')$$,
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, '2030-01-07 16:00-05'::timestamptz,
            '2030-01-07 16:45-05'::timestamptz, 35000, 'BOOKED', 'PANEL', 'Degradado')$$,
  'la hora final y el precio salen del servicio, y el inicio queda sin segundos');
select is((select source::text from public.create_appointment('50000000-0000-0000-0000-000000000001', '2030-01-07 10:00-05',
  p_client_id => 'c0000000-0000-0000-0000-000000000001', p_source => 'VOICE')), 'VOICE', 'origen VOICE');
select throws_ok(format($$select public.create_appointment('50000000-0000-0000-0000-000000000001', '2030-01-07 11:00-05',
  p_client_id => 'c0000000-0000-0000-0000-000000000001', p_source => %L)$$, s), 'P0001', 'VALIDATION_ERROR', 'origen rechazado: ' || s)
  from unnest(array['LINK', 'WHATSAPP']) s;
select throws_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', null,
  p_client_id => 'c0000000-0000-0000-0000-000000000001')$$, 'P0001', 'VALIDATION_ERROR', 'sin hora');
select throws_ok(format('select pg_temp.book(%L, %L)', '11:00', id), 'P0001', 'SERVICE_INACTIVE', 'servicio ' || why)
  from (values ('50000000-0000-0000-0000-000000000003', 'desactivado'), ('50000000-0000-0000-0000-00000000000b', 'de otro barbero'),
               ('50000000-0000-0000-0000-0000000000ff', 'inexistente')) t(id, why);
select throws_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', '2030-01-07 11:00-05',
  p_client_id => 'c0000000-0000-0000-0000-000000000001', p_notes => repeat('x', 301))$$,
  'P0001', 'VALIDATION_ERROR', 'notas de 301 caracteres');

-- Rechazos. A ya tiene citas de 10:00 a 10:30 y de 16:00 a 16:45, y un bloqueo de 17:00 a 18:00.
select throws_ok(format('select pg_temp.book(%L)', at), 'P0001', code, code || ' a las ' || at)
  from (values ('12:15', 'OUTSIDE_WORKING_HOURS'), ('09:45', 'OUTSIDE_WORKING_HOURS'), ('20:00', 'OUTSIDE_WORKING_HOURS'),
               ('16:45', 'TIME_OFF_CONFLICT'), ('17:30', 'TIME_OFF_CONFLICT'),
               ('16:30', 'SLOT_TAKEN'), ('15:45', 'SLOT_TAKEN'), ('10:15', 'SLOT_TAKEN')) t(at, code);
select throws_ok($$select pg_temp.book('12:00', '50000000-0000-0000-0000-000000000002')$$,
  'P0001', 'OUTSIDE_WORKING_HOURS', '45 minutos a las 12:00 se meten en el almuerzo');
select lives_ok($$select pg_temp.book('10:30')$$, 'seguida de otra cita');
select lives_ok($$select pg_temp.book('18:07')$$, 'no tiene que coincidir con el intervalo');

create function pg_temp.error_detail(p_sql text) returns text language plpgsql as $$
declare v text; begin execute p_sql; return null;
exception when others then get stacked diagnostics v = pg_exception_detail; return v; end $$;
select is(pg_temp.error_detail($$select pg_temp.book('16:30')$$), 'Ese horario ya no está disponible', 'mensaje en español');

-- Hora pasada, con 5 minutos de margen (fuera de horario permitido para no depender de la hora del test)
select throws_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', now() - interval '10 minutes',
  p_client_id => 'c0000000-0000-0000-0000-000000000001', p_allow_outside_hours => true)$$, 'P0001', 'IN_THE_PAST', 'hace 10 minutos');
select lives_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', now() - interval '3 minutes',
  p_client_id => 'c0000000-0000-0000-0000-000000000001', p_allow_outside_hours => true)$$, 'hace 3 minutos');

-- Fuera de horario con permiso
select lives_ok($$select pg_temp.book('20:00', p_outside => true)$$, 'cita nocturna con permiso');
select throws_ok($$select pg_temp.book('20:15', p_outside => true)$$, 'P0001', 'SLOT_TAKEN', 'el permiso no se salta las citas');
select throws_ok($$select pg_temp.book('17:30', p_outside => true)$$, 'P0001', 'TIME_OFF_CONFLICT', 'el permiso no se salta los bloqueos');

-- Cliente
create function pg_temp.book_new(p_at text, p_name text, p_phone text default null) returns public.appointments language sql as $$
  select public.create_appointment('50000000-0000-0000-0000-000000000001', ('2030-01-07 ' || p_at || '-05')::timestamptz,
    p_client_name => p_name, p_client_phone => p_phone)
$$;
select is((select count(*)::int from public.clients), 1, 'agendar con un cliente existente no crea otro');
select is((select client_id from pg_temp.book_new('11:00', 'Carlos G.', '(300) 123-4567')),
  'c0000000-0000-0000-0000-000000000001'::uuid, 'un teléfono guardado usa ese cliente');
select results_eq('select name, phone from public.clients', $$values ('Carlos G.', '+573001234567')$$, 'y actualiza su nombre');
select lives_ok($$select pg_temp.book_new('11:30', ' Pedro ', '310 000 0000')$$, 'cliente nuevo con teléfono');
select results_eq($$select name from public.clients where phone = '+573100000000'$$, $$values ('Pedro')$$, 'queda guardado');
select lives_ok($$select pg_temp.book_new('12:00', 'Pedro')$$, 'cliente nuevo sin teléfono');
select is((select count(*)::int from public.clients where name = 'Pedro'), 2, 'sin teléfono siempre crea otro');
select throws_ok(format('select pg_temp.book_new(%L, %L)', '14:00', n), 'P0001', 'CLIENT_REQUIRED', format('sin cliente (%L)', n))
  from unnest(array[null, '  ']) n;
select throws_ok($$select pg_temp.book_new('14:00', 'Luis', '12345')$$, 'P0001', 'INVALID_PHONE', 'teléfono inválido');
select throws_ok($$select pg_temp.book_new('14:00', repeat('x', 101))$$, 'P0001', 'VALIDATION_ERROR', 'nombre muy largo');
select throws_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', '2030-01-07 14:00-05',
  p_client_id => 'c0000000-0000-0000-0000-00000000000b')$$, 'P0001', 'NOT_FOUND', 'cliente de otro barbero');
select throws_ok($$select pg_temp.book_new('16:30', 'Fantasma', '3200000000')$$, 'P0001', 'SLOT_TAKEN', 'cliente nuevo en hora ocupada');
select is_empty($$select 1 from public.clients where name = 'Fantasma'$$, 'un rechazo no deja el cliente guardado');

reset role;
select is((select name from public.clients where id = 'c0000000-0000-0000-0000-00000000000b'), 'Andrés Mejía',
  'el cliente de B con el mismo teléfono no cambia');

select * from finish();
rollback;

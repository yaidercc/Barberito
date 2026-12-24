-- Spec citas: mover y cambiar de estado. Lunes 2030-01-07.
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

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
-- Citas de A: 1 de 14:00 a 14:30 (a $20.000, precio viejo), 2 de 15:00 a 15:30. Una de B a las 14:00.
insert into public.appointments (id, barber_id, client_id, service_id, starts_at, ends_at, price, notes) values
  ('a0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001', '2030-01-07 14:00-05', '2030-01-07 14:30-05', 20000, 'Nota'),
  ('a0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001', '2030-01-07 15:00-05', '2030-01-07 15:30-05', 25000, null),
  -- Cliente en la silla: empezó hace 20 minutos.
  ('a0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001', date_trunc('minute', now()) - interval '20 minutes',
   date_trunc('minute', now()) + interval '10 minutes', 25000, null),
  ('a0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000b',
   '50000000-0000-0000-0000-00000000000b', '2030-01-07 14:00-05', '2030-01-07 14:30-05', 20000, null);
insert into public.time_off (barber_id, starts_at, ends_at)
values ('00000000-0000-0000-0000-00000000000a', '2030-01-07 17:00-05', '2030-01-07 18:00-05');

create function pg_temp.move(p_n text, p_at text, p_service uuid default null, p_notes text default null, p_outside boolean default false)
returns table (starts text, ends text, price int, notes text) language sql as $$
  select to_char(r.starts_at at time zone 'America/Bogota', 'HH24:MI'), to_char(r.ends_at at time zone 'America/Bogota', 'HH24:MI'),
         r.price, r.notes
  from public.reschedule_appointment(('a0000000-0000-0000-0000-00000000000' || p_n)::uuid,
    ('2030-01-07 ' || p_at || '-05')::timestamptz, p_service, p_notes, p_outside) r
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

-- Mover
select results_eq($$select * from pg_temp.move('1', '14:15')$$, $$values ('14:15', '14:45', 20000, 'Nota')$$,
  'se corre 15 minutos: no choca consigo misma y conserva precio, duración y notas');
select results_eq($$select * from pg_temp.move('1', '10:00', '50000000-0000-0000-0000-000000000001')$$,
  $$values ('10:00', '10:30', 20000, 'Nota')$$, 'mandar el mismo servicio no cambia el precio');
select results_eq($$select * from pg_temp.move('1', '10:00', '50000000-0000-0000-0000-000000000002')$$,
  $$values ('10:00', '10:45', 35000, 'Nota')$$, 'otro servicio cambia la hora final y el precio');
select throws_ok(format('select * from pg_temp.move(%L, %L)', '1', at), 'P0001', code, 'mover: ' || code)
  from (values ('12:00', 'OUTSIDE_WORKING_HOURS'), ('17:15', 'TIME_OFF_CONFLICT'), ('14:30', 'SLOT_TAKEN')) t(at, code);
select throws_ok($$select public.reschedule_appointment('a0000000-0000-0000-0000-000000000001', now() - interval '1 hour')$$,
  'P0001', 'IN_THE_PAST', 'mover: IN_THE_PAST');
select results_eq($$select starts_at, ends_at from public.appointments where id = 'a0000000-0000-0000-0000-000000000001'$$,
  $$values ('2030-01-07 10:00-05'::timestamptz, '2030-01-07 10:45-05'::timestamptz)$$, 'un rechazo deja la cita como estaba');
select throws_ok(format('select * from pg_temp.move(%L, %L, %L)', '1', '10:00', id), 'P0001', 'SERVICE_INACTIVE', 'mover a un servicio no disponible')
  from unnest(array['50000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-00000000000b']) id;
select throws_ok($$select public.reschedule_appointment('a0000000-0000-0000-0000-000000000001', null)$$,
  'P0001', 'VALIDATION_ERROR', 'mover sin hora');
select results_eq($$select starts, ends from pg_temp.move('1', '20:00', p_outside => true)$$, $$values ('20:00', '20:45')$$,
  'mover fuera de horario con permiso');

-- Solo notas: la cita está fuera de horario y no se vuelve a revisar
select results_eq($$select notes from pg_temp.move('1', '20:00', p_notes => 'Otra')$$, $$values ('Otra')$$, 'cambiar solo las notas');
select results_eq($$select notes from pg_temp.move('1', '20:00')$$, $$values ('Otra')$$, 'sin notas se conservan');
select results_eq($$select notes from pg_temp.move('1', '20:00', p_notes => '')$$, $$values (null::text)$$, 'notas vacías se borran');
select throws_ok($$select * from pg_temp.move('1', '20:00', p_notes => repeat('x', 301))$$, 'P0001', 'VALIDATION_ERROR', 'notas muy largas');

-- Cliente en la silla
select results_eq($$select ends_at - starts_at, price from public.reschedule_appointment('a0000000-0000-0000-0000-000000000003',
    date_trunc('minute', now()) - interval '20 minutes', '50000000-0000-0000-0000-000000000002', p_allow_outside_hours => true)$$,
  $$values (interval '45 minutes', 35000)$$, 'cambiar el servicio de una cita que ya empezó');
reset role;
update public.appointments set ends_at = starts_at + interval '30 minutes', service_id = '50000000-0000-0000-0000-000000000001'
  where id = 'a0000000-0000-0000-0000-000000000003';
insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price)
  select barber_id, client_id, service_id, ends_at, ends_at + interval '30 minutes', price
  from public.appointments where id = 'a0000000-0000-0000-0000-000000000003';
set local role authenticated;
select throws_ok($$select public.reschedule_appointment('a0000000-0000-0000-0000-000000000003',
    date_trunc('minute', now()) - interval '20 minutes', '50000000-0000-0000-0000-000000000002', p_allow_outside_hours => true)$$,
  'P0001', 'SLOT_TAKEN', 'pero no si choca con la siguiente');

-- Citas ajenas
select throws_ok($$select * from pg_temp.move('b', '16:00')$$, 'P0001', 'NOT_FOUND', 'no se mueve la cita de otro barbero');
select throws_ok($$select public.set_appointment_status('a0000000-0000-0000-0000-00000000000b', 'DONE')$$,
  'P0001', 'NOT_FOUND', 'no se cambia el estado de la cita de otro barbero');
select throws_ok($$select public.set_appointment_status(gen_random_uuid(), 'DONE')$$, 'P0001', 'NOT_FOUND', 'cita inexistente');

-- Estados: las 16 combinaciones. Cada una parte de la cita 2 puesta en el estado inicial.
reset role;
create function pg_temp.transition(p_from public.appointment_status, p_to public.appointment_status) returns text
language plpgsql as $$
begin
  set local role postgres;
  update public.appointments set status = p_from where id = 'a0000000-0000-0000-0000-000000000002';
  set local role authenticated;
  return (public.set_appointment_status('a0000000-0000-0000-0000-000000000002', p_to)).status;
exception when raise_exception then return sqlerrm;
end $$;
select is(pg_temp.transition(f, t),
    case when f = 'BOOKED' and t <> 'BOOKED' or f <> 'BOOKED' and t = 'BOOKED' then t::text else 'INVALID_STATUS_TRANSITION' end,
    format('%s -> %s', f, t))
  from unnest(enum_range(null::public.appointment_status)) f, unnest(enum_range(null::public.appointment_status)) t;
set local role authenticated;
select throws_ok($$select public.set_appointment_status('a0000000-0000-0000-0000-000000000002', null)$$,
  'P0001', 'INVALID_STATUS_TRANSITION', 'estado vacío');

-- Marcar como hecha no cambia nada más, y una cita cerrada no se mueve
select is(pg_temp.transition('BOOKED', 'DONE'), 'DONE', 'se marca como hecha');
select results_eq($$select starts_at, price from public.appointments where id = 'a0000000-0000-0000-0000-000000000002'$$,
  $$values ('2030-01-07 15:00-05'::timestamptz, 25000)$$, 'DONE conserva hora y precio');
select throws_ok($$select * from pg_temp.move('2', '16:00')$$, 'P0001', 'INVALID_STATUS_TRANSITION', 'una cita DONE no se mueve');

-- Deshacer
select lives_ok($$select public.set_appointment_status('a0000000-0000-0000-0000-000000000003', 'CANCELLED')$$, 'se cancela una cita que ya empezó');
select lives_ok($$select public.set_appointment_status('a0000000-0000-0000-0000-000000000003', 'BOOKED')$$, 'se deshace aunque su hora ya pasó');
select is(pg_temp.transition('BOOKED', 'CANCELLED'), 'CANCELLED', 'se cancela y otro ocupa el hueco');
set local role authenticated;
select lives_ok($$select public.create_appointment('50000000-0000-0000-0000-000000000001', '2030-01-07 15:00-05', p_client_name => 'Otro')$$,
  'el hueco cancelado se puede ocupar');
select is(pg_temp.transition(f, 'BOOKED'), 'SLOT_TAKEN', 'no se deshace si el hueco se ocupó: ' || f)
  from unnest(array['CANCELLED', 'NO_SHOW']::public.appointment_status[]) f;

reset role;
select results_eq($$select starts_at, status::text from public.appointments where id = 'a0000000-0000-0000-0000-00000000000b'$$,
  $$values ('2030-01-07 14:00-05'::timestamptz, 'BOOKED')$$, 'la cita de B sigue igual');

select * from finish();
rollback;

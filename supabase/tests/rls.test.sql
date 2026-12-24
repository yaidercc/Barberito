-- Specs privacidad y cuentas: registro, aislamiento entre barberos y permisos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(51);

-- Registro -----------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"name":" Juan Pérez ","shop_name":"Barbería Cabrera"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"name":"Barbero B","shop_name":"Barbería B"}');

select results_eq(
  $$select name, shop_name, timezone, slot_interval_min::int, address, confirmation_note
    from public.barbers where id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values ('Juan Pérez', 'Barbería Cabrera', 'America/Bogota', 15, null::text,
            'Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.')$$,
  'el registro crea el perfil con sus valores iniciales');
select throws_ok(
  format($$insert into auth.users (id, email, raw_user_meta_data)
    values ('00000000-0000-0000-0000-00000000000c', 'c@test.local', %L)$$, meta),
  code, null, 'registro rechazado con datos: ' || meta)
  from (values ('{"shop_name":"Barbería"}', '23502'), ('{"name":"Juan"}', '23502'),
               ('{"name":"  ","shop_name":"Barbería"}', '23514')) t(meta, code);
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000c'), 0,
  'un registro rechazado no deja cuenta');

-- Un registro de cada tabla para A y para B.
insert into public.services (id, barber_id, name, price)
  select ('50000000-0000-0000-0000-00000000000' || right(id::text, 1))::uuid, id, 'Corte', 25000
  from public.barbers where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
insert into public.clients (id, barber_id, name)
  select ('c0000000-0000-0000-0000-00000000000' || right(barber_id::text, 1))::uuid, barber_id, 'Cliente'
  from public.services where id::text like '50000000-%';
insert into public.working_hours (barber_id, weekday, start_time, end_time)
  select barber_id, 1, '10:00', '12:00' from public.services where id::text like '50000000-%';
insert into public.time_off (barber_id, starts_at, ends_at)
  select barber_id, '2027-01-04 15:00+00', '2027-01-04 16:00+00' from public.services where id::text like '50000000-%';
insert into public.appointments (barber_id, client_id, service_id, starts_at, ends_at, price)
  select s.barber_id, c.id, s.id, '2027-01-04 15:00+00', '2027-01-04 15:30+00', 25000
  from public.services s join public.clients c using (barber_id) where s.id::text like '50000000-%';

-- Sesión del barbero A ----------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select results_eq('select id from public.barbers',
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid)$$, 'A solo ve su perfil');
select results_eq(format('select barber_id from public.%I', t),
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid)$$, 'A solo ve lo suyo en ' || t)
  from unnest(array['services', 'working_hours', 'time_off', 'clients', 'appointments']) t;

select is_empty($$update public.barbers set name = 'Hack' where id = '00000000-0000-0000-0000-00000000000b' returning 1$$,
  'A no cambia el perfil de B');
select is_empty(format($$update public.%I set name = 'Hack' where barber_id = '00000000-0000-0000-0000-00000000000b' returning 1$$, t),
  'A no cambia datos de B en ' || t) from unnest(array['services', 'clients']) t;
select is_empty($$update public.time_off set reason = 'Hack' where barber_id = '00000000-0000-0000-0000-00000000000b' returning 1$$,
  'A no cambia bloqueos de B');
select is_empty($$delete from public.time_off where barber_id = '00000000-0000-0000-0000-00000000000b' returning 1$$,
  'A no borra bloqueos de B');

select throws_ok($$insert into public.services (barber_id, name, price) values ('00000000-0000-0000-0000-00000000000b', 'Hack', 1)$$,
  '42501', null, 'A no crea servicios a nombre de B');
select throws_ok($$insert into public.clients (barber_id, name) values ('00000000-0000-0000-0000-00000000000b', 'Hack')$$,
  '42501', null, 'A no crea clientes a nombre de B');
select throws_ok($$insert into public.time_off (barber_id, starts_at, ends_at)
  values ('00000000-0000-0000-0000-00000000000b', now(), now() + interval '1 hour')$$,
  '42501', null, 'A no crea bloqueos a nombre de B');

-- Lo que A sí puede hacer con sus datos.
select lives_ok($$update public.barbers set name = 'Juan', shop_name = 'Cabrera', address = 'Calle 10',
  confirmation_note = 'Nos vemos', slot_interval_min = 30$$, 'A edita su perfil');
select is((select address from public.barbers), 'Calle 10', 'la dirección queda guardada');
select lives_ok($$insert into public.services (barber_id, name, price)
  values ('00000000-0000-0000-0000-00000000000a', 'Barba', 15000)$$, 'A crea un servicio');
select lives_ok($$update public.services set duration_min = 40, is_active = false$$, 'A ajusta y desactiva servicios');
select lives_ok($$insert into public.clients (barber_id, name, phone)
  values ('00000000-0000-0000-0000-00000000000a', 'Nuevo', '300 123 4567')$$, 'A crea un cliente con teléfono');
select lives_ok($$insert into public.time_off (barber_id, starts_at, ends_at)
  values ('00000000-0000-0000-0000-00000000000a', now(), now() + interval '1 hour')$$, 'A crea un bloqueo');
select lives_ok($$update public.time_off set reason = 'Almuerzo'$$, 'A cambia un bloqueo');
select lives_ok($$delete from public.time_off$$, 'A borra sus bloqueos');

-- Lo que A no puede hacer ni con sus datos.
select throws_ok(q, '42501', null, 'sin permiso: ' || q) from unnest(array[
  $$update public.barbers set id = gen_random_uuid()$$,
  $$update public.barbers set timezone = 'UTC'$$,
  $$update public.barbers set created_at = now()$$,
  $$delete from public.barbers$$,
  $$delete from public.services$$,
  $$delete from public.clients$$,
  $$insert into public.appointments default values$$,
  $$update public.appointments set status = 'DONE'$$,
  $$delete from public.appointments$$,
  $$insert into public.working_hours default values$$,
  $$update public.working_hours set weekday = 2$$,
  $$delete from public.working_hours$$
]) q;

-- Sin sesión ---------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims = '';
select throws_ok(format('select * from public.%I', t), '42501', null, 'anon no lee ' || t)
  from unnest(array['barbers', 'services', 'working_hours', 'time_off', 'clients', 'appointments']) t;
select throws_ok($$select public.normalize_phone('3001234567')$$, '42501', null, 'anon no ejecuta funciones');
reset role;

-- Red de seguridad para las fases siguientes: revisa todo lo que exista en public.
select is_empty($$select relname from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  'todas las tablas tienen RLS');
select is_empty($$select relname, privilege from pg_class
  cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) privilege
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm')
    and has_table_privilege('anon', oid, privilege)$$, 'anon no tiene permisos en ninguna tabla');
select is_empty($$select proname from pg_proc
  where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'EXECUTE')$$,
  'anon no puede ejecutar ninguna función');

-- Borrado de la cuenta ------------------------------------------------------
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from (
    select id from public.barbers where id = '00000000-0000-0000-0000-00000000000a'
    union all select id from public.services where barber_id = '00000000-0000-0000-0000-00000000000a'
    union all select id from public.working_hours where barber_id = '00000000-0000-0000-0000-00000000000a'
    union all select id from public.time_off where barber_id = '00000000-0000-0000-0000-00000000000a'
    union all select id from public.clients where barber_id = '00000000-0000-0000-0000-00000000000a'
    union all select id from public.appointments where barber_id = '00000000-0000-0000-0000-00000000000a') x), 0,
  'borrar la cuenta borra todos sus datos');
select is((select count(*)::int from public.appointments where barber_id = '00000000-0000-0000-0000-00000000000b'), 1,
  'los datos de B siguen igual');

select * from finish();
rollback;

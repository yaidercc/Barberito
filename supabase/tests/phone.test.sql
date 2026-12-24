-- Spec clientes: formato y unicidad del teléfono.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

select is(public.normalize_phone('300 123 4567'), '+573001234567', '10 dígitos con espacios');
select is(public.normalize_phone('(300) 123-4567'), '+573001234567', 'paréntesis y guion');
select is(public.normalize_phone('300.123.4567'), '+573001234567', 'puntos');
select is(public.normalize_phone('57 300 123 4567'), '+573001234567', 'indicativo sin +');
select is(public.normalize_phone('+573001234567'), '+573001234567', 'ya normalizado');
select is(public.normalize_phone('+1 305 555 0100'), '+13055550100', 'otro país');
select is(public.normalize_phone(''), null, 'vacío');
select is(public.normalize_phone('   '), null, 'solo espacios');
select is(public.normalize_phone(null), null, 'null');
select throws_ok($$select public.normalize_phone('12345')$$, 'P0001', 'INVALID_PHONE', 'muy corto');
select throws_ok($$select public.normalize_phone('300abc4567')$$, 'P0001', 'INVALID_PHONE', 'con letras');
select throws_ok($$select public.normalize_phone('+1234567')$$, 'P0001', 'INVALID_PHONE', '+ con 7 dígitos');
select throws_ok($$select public.normalize_phone('+1234567890123456')$$, 'P0001', 'INVALID_PHONE', '+ con 16 dígitos');

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"name":"Barbero A","shop_name":"Barbería A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"name":"Barbero B","shop_name":"Barbería B"}');

insert into public.clients (id, barber_id, name, phone) values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Carlos', '300 123 4567');
select is((select phone from public.clients where id = 'c0000000-0000-0000-0000-000000000001'),
  '+573001234567', 'el teléfono se normaliza al insertar');

select throws_ok(
  $$insert into public.clients (barber_id, name, phone)
    values ('00000000-0000-0000-0000-00000000000a', 'Otro', '(300) 123-4567')$$,
  '23505', null, 'teléfono repetido con otro formato');
select lives_ok(
  $$insert into public.clients (barber_id, name, phone)
    values ('00000000-0000-0000-0000-00000000000b', 'Carlos', '3001234567')$$,
  'otro barbero puede tener el mismo teléfono');

update public.clients set phone = '310 000 0000' where id = 'c0000000-0000-0000-0000-000000000001';
select is((select phone from public.clients where id = 'c0000000-0000-0000-0000-000000000001'),
  '+573100000000', 'el teléfono se normaliza al actualizar');
update public.clients set phone = ' ' where id = 'c0000000-0000-0000-0000-000000000001';
select is((select phone from public.clients where id = 'c0000000-0000-0000-0000-000000000001'),
  null, 'un teléfono en blanco queda vacío');
select throws_ok(
  $$insert into public.clients (barber_id, name, phone)
    values ('00000000-0000-0000-0000-00000000000a', 'Malo', '12345')$$,
  'P0001', 'INVALID_PHONE', 'no guarda un teléfono inválido');

select * from finish();
rollback;

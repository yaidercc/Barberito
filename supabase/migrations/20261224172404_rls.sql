-- Permisos y seguridad por fila (RLS).
-- Los grant dicen qué operaciones existen. RLS dice sobre qué filas.
-- Sin sesión (anon) no hay acceso a nada.

-- 1. Quitar los permisos amplios que Supabase da por defecto, ahora y en objetos futuros.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
-- Ojo: cada función nueva también necesita "revoke execute ... from public" en su migración.

-- 2. Dar al barbero con sesión solo lo que la app usa.
--    Citas y horario son de solo lectura: se escriben con funciones (fase 2).
grant select on public.barbers, public.services, public.working_hours,
                public.time_off, public.clients, public.appointments to authenticated;

grant update (name, shop_name, address, confirmation_note, slot_interval_min)
  on public.barbers to authenticated;

grant insert on public.services to authenticated;
grant update (name, duration_min, price, color, is_active) on public.services to authenticated;

grant insert, delete on public.time_off to authenticated;
grant update (starts_at, ends_at, reason) on public.time_off to authenticated;

grant insert on public.clients to authenticated;
grant update (name, phone) on public.clients to authenticated;

-- 3. Seguridad por fila. Con RLS activado y sin política, no se ve ninguna fila.
--    (select auth.uid()) se calcula una vez por consulta, no una vez por fila.
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.working_hours enable row level security;
alter table public.time_off enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;

create policy barbers_select_own on public.barbers
  for select to authenticated using (id = (select auth.uid()));
create policy barbers_update_own on public.barbers
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy services_select_own on public.services
  for select to authenticated using (barber_id = (select auth.uid()));
create policy services_insert_own on public.services
  for insert to authenticated with check (barber_id = (select auth.uid()));
create policy services_update_own on public.services
  for update to authenticated
  using (barber_id = (select auth.uid())) with check (barber_id = (select auth.uid()));

create policy working_hours_select_own on public.working_hours
  for select to authenticated using (barber_id = (select auth.uid()));

create policy time_off_select_own on public.time_off
  for select to authenticated using (barber_id = (select auth.uid()));
create policy time_off_insert_own on public.time_off
  for insert to authenticated with check (barber_id = (select auth.uid()));
create policy time_off_update_own on public.time_off
  for update to authenticated
  using (barber_id = (select auth.uid())) with check (barber_id = (select auth.uid()));
create policy time_off_delete_own on public.time_off
  for delete to authenticated using (barber_id = (select auth.uid()));

create policy clients_select_own on public.clients
  for select to authenticated using (barber_id = (select auth.uid()));
create policy clients_insert_own on public.clients
  for insert to authenticated with check (barber_id = (select auth.uid()));
create policy clients_update_own on public.clients
  for update to authenticated
  using (barber_id = (select auth.uid())) with check (barber_id = (select auth.uid()));

create policy appointments_select_own on public.appointments
  for select to authenticated using (barber_id = (select auth.uid()));

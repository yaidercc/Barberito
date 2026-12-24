-- Al mover una cita sin cambiarle el servicio, reschedule_appointment conserva la duración de la
-- cita y acepta un servicio desactivado. available_slots debe ofrecer horas con esa misma regla.

-- Horas libres para un servicio del barbero de la sesión. No ofrece horas pasadas.
--   * p_exclude_appointment: cita que se está moviendo. No choca consigo misma y, si conserva el
--     servicio, se usa su propia duración y no se exige que el servicio siga activo.
-- Error: SERVICE_INACTIVE si el servicio no existe, es de otro barbero o está desactivado.
create or replace function public.available_slots(
  p_service_id uuid,
  p_date date,
  p_exclude_appointment uuid default null
)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_duration int;
begin
  select extract(epoch from a.ends_at - a.starts_at)::int / 60 into v_duration
  from public.appointments a
  where a.id = p_exclude_appointment and a.barber_id = auth.uid() and a.service_id = p_service_id;

  if not found then
    select s.duration_min into v_duration
    from public.services s
    where s.id = p_service_id and s.barber_id = auth.uid() and s.is_active;

    if not found then
      perform public._raise_app_error('SERVICE_INACTIVE');
    end if;
  end if;

  return query
    select s.starts_at, s.ends_at
    from public._compute_slots(auth.uid(), p_date, v_duration, now(), p_exclude_appointment) s;
end;
$$;

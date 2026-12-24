-- Lógica de la agenda: horas libres, citas, búsqueda de clientes y horario.
--
-- Las funciones que empiezan por "_" son internas: la app no las puede llamar.
-- Las demás usan security definer (corren con permisos de su dueño), porque el barbero no
-- escribe directo en citas ni horario. Eso se salta RLS: por eso cada consulta filtra
-- por auth.uid(). Al portar a otro backend, auth.uid() es "el barbero de la sesión".

-- ============================================================================
-- Errores
-- ============================================================================

-- Lanza un error de negocio: el código va en message y el texto para el barbero en detail.
create function public._raise_app_error(p_code text, p_detail text default null)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using
    errcode = 'P0001',
    message = p_code,
    detail = coalesce(p_detail, case p_code
      when 'NOT_FOUND' then 'No encontramos ese registro'
      when 'SLOT_TAKEN' then 'Ese horario ya no está disponible'
      when 'TIME_OFF_CONFLICT' then 'Tienes ese horario bloqueado'
      when 'OUTSIDE_WORKING_HOURS' then 'Está fuera de tu horario de trabajo'
      when 'IN_THE_PAST' then 'Esa hora ya pasó'
      when 'SERVICE_INACTIVE' then 'Ese servicio no está disponible'
      when 'INVALID_STATUS_TRANSITION' then 'La cita no permite ese cambio'
      when 'CLIENT_REQUIRED' then 'Falta el cliente'
      else 'Revisa los datos e intenta de nuevo'
    end);
end;
$$;

-- ============================================================================
-- Horas libres
-- ============================================================================

-- Rangos de trabajo de un día local del barbero, como momentos exactos.
-- Los bloques que se tocan se unen: 10-12 y 12-14 son un solo rango 10-14.
create function public._working_ranges(p_barber_id uuid, p_date date)
returns setof tstzrange
language sql
stable
set search_path = ''
as $$
  select unnest(range_agg(tstzrange(
    (p_date + w.start_time) at time zone b.timezone,
    (p_date + w.end_time) at time zone b.timezone,
    '[)'
  )))
  from public.barbers b
  join public.working_hours w on w.barber_id = b.id
  where b.id = p_barber_id
    and w.weekday = extract(isodow from p_date);
$$;

-- Horas de inicio en las que cabe una duración (en minutos) en un día.
--   1. Genera candidatos desde el inicio de cada rango, cada slot_interval_min.
--   2. Quita los que no alcanzan a terminar dentro del rango.
--   3. Quita los anteriores a p_not_before y los que se cruzan con citas activas o bloqueos.
-- p_exclude_appointment: cita que se está moviendo, para que no choque consigo misma.
create function public._compute_slots(
  p_barber_id uuid,
  p_date date,
  p_duration int,
  p_not_before timestamptz,
  p_exclude_appointment uuid default null
)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
set search_path = ''
as $$
  with candidates as (
    select c as slot_start, c + make_interval(mins => p_duration) as slot_end
    from public.barbers b
    cross join public._working_ranges(p_barber_id, p_date) r
    cross join generate_series(
      lower(r),
      upper(r) - make_interval(mins => p_duration),
      make_interval(mins => b.slot_interval_min)
    ) c
    where b.id = p_barber_id
  )
  select c.slot_start, c.slot_end
  from candidates c
  where c.slot_start >= p_not_before
    and not exists (
      select 1 from public.appointments a
      where a.barber_id = p_barber_id
        and a.status in ('BOOKED', 'DONE')
        and a.id is distinct from p_exclude_appointment
        and a.starts_at < c.slot_end and a.ends_at > c.slot_start
    )
    and not exists (
      select 1 from public.time_off t
      where t.barber_id = p_barber_id
        and t.starts_at < c.slot_end and t.ends_at > c.slot_start
    )
  order by c.slot_start;
$$;

-- Horas libres para un servicio del barbero de la sesión. No ofrece horas pasadas.
-- Error: SERVICE_INACTIVE si el servicio no existe, es de otro barbero o está desactivado.
create function public.available_slots(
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
  select s.duration_min into v_duration
  from public.services s
  where s.id = p_service_id and s.barber_id = auth.uid() and s.is_active;

  if not found then
    perform public._raise_app_error('SERVICE_INACTIVE');
  end if;

  return query
    select s.starts_at, s.ends_at
    from public._compute_slots(auth.uid(), p_date, v_duration, now(), p_exclude_appointment) s;
end;
$$;

revoke execute on function
  public._raise_app_error(text, text),
  public._working_ranges(uuid, date),
  public._compute_slots(uuid, date, int, timestamptz, uuid),
  public.available_slots(uuid, date, uuid)
from public, anon, authenticated;
grant execute on function public.available_slots(uuid, date, uuid) to authenticated;

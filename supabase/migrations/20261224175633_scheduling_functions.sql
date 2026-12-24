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

-- ============================================================================
-- Citas
-- ============================================================================

-- Motivo por el que una cita no cabe en un horario, o null si se puede.
-- Devuelve el primero que encuentre: IN_THE_PAST, OUTSIDE_WORKING_HOURS, TIME_OFF_CONFLICT, SLOT_TAKEN.
-- p_allow_outside_hours solo se salta el horario laboral; lo demás se revisa siempre.
create function public._slot_rejection(
  p_barber_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_not_before timestamptz,
  p_allow_outside_hours boolean default false,
  p_exclude_appointment uuid default null
)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_local_date date;
begin
  if p_starts_at < p_not_before then
    return 'IN_THE_PAST';
  end if;

  if not coalesce(p_allow_outside_hours, false) then
    select (p_starts_at at time zone b.timezone)::date into v_local_date
    from public.barbers b where b.id = p_barber_id;

    if not exists (
      select 1 from public._working_ranges(p_barber_id, v_local_date) r
      where r @> tstzrange(p_starts_at, p_ends_at, '[)')
    ) then
      return 'OUTSIDE_WORKING_HOURS';
    end if;
  end if;

  if exists (
    select 1 from public.time_off t
    where t.barber_id = p_barber_id
      and t.starts_at < p_ends_at and t.ends_at > p_starts_at
  ) then
    return 'TIME_OFF_CONFLICT';
  end if;

  if exists (
    select 1 from public.appointments a
    where a.barber_id = p_barber_id
      and a.status in ('BOOKED', 'DONE')
      and a.id is distinct from p_exclude_appointment
      and a.starts_at < p_ends_at and a.ends_at > p_starts_at
  ) then
    return 'SLOT_TAKEN';
  end if;

  return null;
end;
$$;

-- Agenda una cita para el barbero de la sesión.
--   * La hora final y el precio salen del servicio, nunca de quien llama.
--   * Cliente: p_client_id, o p_client_name con teléfono opcional. Si el teléfono ya es de un
--     cliente, se usa ese y se actualiza su nombre.
--   * Se puede agendar hasta 5 minutos tarde, para el cliente que acaba de llegar.
--   * Todo corre en una transacción: si falla, tampoco queda el cliente nuevo.
-- Errores: VALIDATION_ERROR, SERVICE_INACTIVE, CLIENT_REQUIRED, NOT_FOUND, INVALID_PHONE
-- y los de _slot_rejection.
create function public.create_appointment(
  p_service_id uuid,
  p_starts_at timestamptz,
  p_client_id uuid default null,
  p_client_name text default null,
  p_client_phone text default null,
  p_notes text default null,
  p_source public.appointment_source default 'PANEL',
  p_allow_outside_hours boolean default false
)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_barber_id   uuid := auth.uid();
  v_starts_at   timestamptz := date_trunc('minute', p_starts_at);
  v_ends_at     timestamptz;
  v_service     public.services;
  v_client_id   uuid;
  v_client_name text := trim(p_client_name);
  v_phone       text;
  v_rejection   text;
  v_appointment public.appointments;
begin
  if v_starts_at is null or p_source is null or p_source not in ('PANEL', 'VOICE') then
    perform public._raise_app_error('VALIDATION_ERROR');
  end if;

  -- Servicio
  select * into v_service from public.services s
  where s.id = p_service_id and s.barber_id = v_barber_id and s.is_active;
  if not found then
    perform public._raise_app_error('SERVICE_INACTIVE');
  end if;
  v_ends_at := v_starts_at + make_interval(mins => v_service.duration_min);

  -- Cliente
  if p_client_id is not null then
    select c.id into v_client_id from public.clients c
    where c.id = p_client_id and c.barber_id = v_barber_id;
    if not found then
      perform public._raise_app_error('NOT_FOUND');
    end if;
  elsif coalesce(v_client_name, '') = '' then
    perform public._raise_app_error('CLIENT_REQUIRED');
  else
    v_phone := public.normalize_phone(p_client_phone);
    -- Sin teléfono nunca hay conflicto: siempre crea un cliente nuevo.
    insert into public.clients as c (barber_id, name, phone)
    values (v_barber_id, v_client_name, v_phone)
    on conflict (barber_id, phone) where phone is not null
      do update set name = excluded.name
    returning c.id into v_client_id;
  end if;

  -- Horario
  v_rejection := public._slot_rejection(
    v_barber_id, v_starts_at, v_ends_at, now() - interval '5 minutes', p_allow_outside_hours);
  if v_rejection is not null then
    perform public._raise_app_error(v_rejection);
  end if;

  insert into public.appointments
    (barber_id, client_id, service_id, starts_at, ends_at, price, source, notes)
  values
    (v_barber_id, v_client_id, v_service.id, v_starts_at, v_ends_at, v_service.price, p_source,
     nullif(trim(p_notes), ''))
  returning * into v_appointment;

  return v_appointment;
exception
  when exclusion_violation then -- otra cita ocupó el hueco después de revisarlo
    perform public._raise_app_error('SLOT_TAKEN');
  when check_violation then     -- notas o nombre demasiado largos
    perform public._raise_app_error('VALIDATION_ERROR');
end;
$$;

revoke execute on function
  public._slot_rejection(uuid, timestamptz, timestamptz, timestamptz, boolean, uuid),
  public.create_appointment(uuid, timestamptz, uuid, text, text, text, public.appointment_source, boolean)
from public, anon, authenticated;
grant execute on function
  public.create_appointment(uuid, timestamptz, uuid, text, text, text, public.appointment_source, boolean)
to authenticated;

-- Mueve una cita BOOKED: cambia la hora, el servicio o las notas.
--   * Mismo servicio (o p_service_id null): conserva la duración y el precio de la cita.
--   * Servicio distinto: toma la duración y el precio del nuevo.
--   * p_notes: null las conserva, '' las borra.
--   * Si el inicio no cambia, no importa que ya haya pasado: el cliente puede estar en la silla.
--   * Si no cambia ni el inicio ni el fin, no se revisa el horario.
-- Errores: VALIDATION_ERROR, NOT_FOUND, INVALID_STATUS_TRANSITION, SERVICE_INACTIVE
-- y los de _slot_rejection.
create function public.reschedule_appointment(
  p_id uuid,
  p_starts_at timestamptz,
  p_service_id uuid default null,
  p_notes text default null,
  p_allow_outside_hours boolean default false
)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_barber_id   uuid := auth.uid();
  v_starts_at   timestamptz := date_trunc('minute', p_starts_at);
  v_ends_at     timestamptz;
  v_appointment public.appointments;
  v_service     public.services;
  v_rejection   text;
begin
  if v_starts_at is null then
    perform public._raise_app_error('VALIDATION_ERROR');
  end if;

  -- for update: si llegan dos cambios a la vez, el segundo espera al primero.
  select * into v_appointment from public.appointments a
  where a.id = p_id and a.barber_id = v_barber_id
  for update;
  if not found then
    perform public._raise_app_error('NOT_FOUND');
  elsif v_appointment.status <> 'BOOKED' then
    perform public._raise_app_error('INVALID_STATUS_TRANSITION');
  end if;

  v_ends_at := v_starts_at + (v_appointment.ends_at - v_appointment.starts_at);

  if p_service_id is distinct from v_appointment.service_id and p_service_id is not null then
    select * into v_service from public.services s
    where s.id = p_service_id and s.barber_id = v_barber_id and s.is_active;
    if not found then
      perform public._raise_app_error('SERVICE_INACTIVE');
    end if;
    v_ends_at := v_starts_at + make_interval(mins => v_service.duration_min);
    v_appointment.service_id := v_service.id;
    v_appointment.price := v_service.price;
  end if;

  if (v_starts_at, v_ends_at) is distinct from (v_appointment.starts_at, v_appointment.ends_at) then
    v_rejection := public._slot_rejection(
      v_barber_id, v_starts_at, v_ends_at,
      case when v_starts_at = v_appointment.starts_at then '-infinity'
           else now() - interval '5 minutes' end,
      p_allow_outside_hours, p_id);
    if v_rejection is not null then
      perform public._raise_app_error(v_rejection);
    end if;
  end if;

  update public.appointments a
  set starts_at = v_starts_at,
      ends_at = v_ends_at,
      service_id = v_appointment.service_id,
      price = v_appointment.price,
      notes = case when p_notes is null then a.notes else nullif(trim(p_notes), '') end
  where a.id = p_id
  returning * into v_appointment;

  return v_appointment;
exception
  when exclusion_violation then
    perform public._raise_app_error('SLOT_TAKEN');
  when check_violation then
    perform public._raise_app_error('VALIDATION_ERROR');
end;
$$;

revoke execute on function
  public.reschedule_appointment(uuid, timestamptz, uuid, text, boolean)
from public, anon, authenticated;
grant execute on function
  public.reschedule_appointment(uuid, timestamptz, uuid, text, boolean)
to authenticated;

-- Cambia el estado de una cita.
--   BOOKED -> DONE, NO_SHOW o CANCELLED
--   DONE, NO_SHOW o CANCELLED -> BOOKED (deshacer)
-- Al deshacer solo importa que nadie haya ocupado el hueco: lo garantiza appointments_no_overlap.
-- Errores: NOT_FOUND, INVALID_STATUS_TRANSITION, SLOT_TAKEN.
create function public.set_appointment_status(p_id uuid, p_status public.appointment_status)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appointment public.appointments;
begin
  select * into v_appointment from public.appointments a
  where a.id = p_id and a.barber_id = auth.uid()
  for update;
  if not found then
    perform public._raise_app_error('NOT_FOUND');
  end if;

  -- Exactamente uno de los dos estados debe ser BOOKED.
  if p_status is null or (v_appointment.status = 'BOOKED') = (p_status = 'BOOKED') then
    perform public._raise_app_error('INVALID_STATUS_TRANSITION');
  end if;

  update public.appointments a set status = p_status
  where a.id = p_id
  returning * into v_appointment;

  return v_appointment;
exception
  when exclusion_violation then
    perform public._raise_app_error('SLOT_TAKEN');
end;
$$;

revoke execute on function
  public.set_appointment_status(uuid, public.appointment_status)
from public, anon, authenticated;
grant execute on function
  public.set_appointment_status(uuid, public.appointment_status)
to authenticated;

-- ============================================================================
-- Clientes
-- ============================================================================

-- Busca clientes por parte del nombre (sin tildes ni mayúsculas) o del teléfono.
-- Vacío: devuelve los de visita más reciente. Máximo 20.
-- strpos en vez de like: así % y _ no funcionan como comodines.
-- Solo lee, así que no necesita security definer: RLS también la protege.
create function public.search_clients(p_query text)
returns table (id uuid, name text, phone text, appointments_count int, last_visit_at timestamptz)
language sql
stable
set search_path = ''
as $$
  with q as (
    select extensions.unaccent(lower(trim(coalesce(p_query, '')))) as text,
           -- Con letras es un nombre: no se busca en el teléfono.
           case when p_query ~ '[[:alpha:]]' then ''
                else regexp_replace(coalesce(p_query, ''), '[^0-9]', '', 'g') end as digits
  )
  select c.id, c.name, c.phone, h.appointments_count, h.last_visit_at
  from public.clients c
  cross join q
  cross join lateral (
    select (count(*) filter (where a.status <> 'CANCELLED'))::int as appointments_count,
           max(a.starts_at) filter (where a.status = 'DONE') as last_visit_at
    from public.appointments a
    where a.barber_id = c.barber_id and a.client_id = c.id
  ) h
  where c.barber_id = (select auth.uid())
    and (strpos(extensions.unaccent(lower(c.name)), q.text) > 0
         or (q.digits <> '' and strpos(c.phone, q.digits) > 0))
  order by h.last_visit_at desc nulls last, c.name
  limit 20;
$$;

revoke execute on function public.search_clients(text) from public, anon, authenticated;
grant execute on function public.search_clients(text) to authenticated;

-- ============================================================================
-- Horario
-- ============================================================================

-- Reemplaza todo el horario semanal del barbero de la sesión.
-- p_blocks: [{ "weekday": 1, "start_time": "10:00", "end_time": "12:30" }, ...]
-- Un día sin bloques queda cerrado. No toca las citas ya agendadas.
-- Si algo es inválido, lanza VALIDATION_ERROR y el horario anterior se conserva.
create function public.replace_working_hours(p_blocks jsonb)
returns setof public.working_hours
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_barber_id uuid := auth.uid();
begin
  if p_blocks is null or jsonb_typeof(p_blocks) <> 'array' then
    perform public._raise_app_error('VALIDATION_ERROR');
  end if;

  -- Bloquea el perfil: si llegan dos horarios a la vez, el segundo espera al primero.
  perform 1 from public.barbers b where b.id = v_barber_id for update;

  delete from public.working_hours w where w.barber_id = v_barber_id;

  insert into public.working_hours (barber_id, weekday, start_time, end_time)
  select v_barber_id, x.weekday, x.start_time, x.end_time
  from jsonb_to_recordset(p_blocks) as x (weekday smallint, start_time time, end_time time);

  if exists (
    select 1 from public.working_hours w
    where w.barber_id = v_barber_id
      and (extract(epoch from w.start_time) % 300 <> 0 or extract(epoch from w.end_time) % 300 <> 0)
  ) then
    perform public._raise_app_error('VALIDATION_ERROR', 'Las horas deben ir de 5 en 5 minutos');
  end if;

  return query
    select * from public.working_hours w
    where w.barber_id = v_barber_id
    order by w.weekday, w.start_time;
exception
  when exclusion_violation then
    perform public._raise_app_error('VALIDATION_ERROR', 'Hay bloques que se cruzan el mismo día');
  when check_violation then
    perform public._raise_app_error('VALIDATION_ERROR', 'Cada bloque debe empezar antes de terminar, en un día válido');
  when not_null_violation then
    perform public._raise_app_error('VALIDATION_ERROR', 'Faltan datos en un bloque');
  when data_exception then -- una hora o un día mal escritos
    perform public._raise_app_error('VALIDATION_ERROR');
end;
$$;

revoke execute on function public.replace_working_hours(jsonb) from public, anon, authenticated;
grant execute on function public.replace_working_hours(jsonb) to authenticated;

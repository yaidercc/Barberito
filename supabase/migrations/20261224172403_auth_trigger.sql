-- Teléfonos normalizados y perfil automático al registrarse.

-- normalize_phone: deja un teléfono en formato internacional (+573001234567).
--   * Ignora espacios, guiones, puntos y paréntesis.
--   * 10 dígitos: número colombiano, agrega +57.
--   * 12 dígitos que empiezan por 57: agrega +.
--   * Con + adelante: acepta de 8 a 15 dígitos.
--   * Vacío: devuelve null. Cualquier otro: error INVALID_PHONE.
create function public.normalize_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[[:space:]().-]', '', 'g');
begin
  if v_phone = '' then
    return null;
  elsif v_phone ~ '^\+[0-9]{8,15}$' then
    return v_phone;
  elsif v_phone ~ '^[0-9]{10}$' then
    return '+57' || v_phone;
  elsif v_phone ~ '^57[0-9]{10}$' then
    return '+' || v_phone;
  end if;

  raise exception 'INVALID_PHONE'
    using detail = 'El teléfono no es válido. Escribe los 10 dígitos o incluye el indicativo del país';
end;
$$;

-- Normaliza el teléfono al guardar un cliente, sin importar quién escriba.
-- security definer: el barbero no necesita permiso para ejecutar normalize_phone.
create function public.set_client_phone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.phone := public.normalize_phone(new.phone);
  return new;
end;
$$;

create trigger clients_normalize_phone
  before insert or update of phone on public.clients
  for each row execute function public.set_client_phone();

-- Postgres deja que cualquiera ejecute una función nueva: se quita.
revoke execute on function public.normalize_phone(text) from public, anon, authenticated;
revoke execute on function public.set_client_phone() from public, anon, authenticated;

-- Crea el perfil del barbero al registrarse, con los datos que manda el formulario
-- (name y shop_name). Si falta alguno, falla y el registro completo se deshace.
-- security definer: quien se registra todavía no tiene permisos sobre barbers.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.barbers (id, name, shop_name)
  values (
    new.id,
    trim(new.raw_user_meta_data ->> 'name'),
    trim(new.raw_user_meta_data ->> 'shop_name')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

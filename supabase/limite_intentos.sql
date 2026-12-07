create table if not exists intentos_apartar (
  id bigint generated always as identity primary key,
  huella text not null,
  creado_en timestamptz not null default now()
);
create index if not exists intentos_apartar_huella_fecha
  on intentos_apartar (huella, creado_en);
alter table intentos_apartar enable row level security;

create or replace function permitir_intento(p_ip text, p_max integer, p_minutos integer)
returns boolean
language plpgsql
as $$
declare
  v_huella text := encode(sha256(convert_to(p_ip, 'UTF8')), 'hex');
  v_recientes integer;
begin
  perform pg_advisory_xact_lock(hashtext('apartar:' || v_huella));
  delete from intentos_apartar where creado_en < now() - interval '1 day';
  select count(*) into v_recientes
    from intentos_apartar
   where huella = v_huella
     and creado_en > now() - make_interval(mins => p_minutos);
  if v_recientes >= p_max then
    return false;
  end if;
  insert into intentos_apartar (huella) values (v_huella);
  return true;
end;
$$;

revoke execute on function permitir_intento(text, integer, integer) from public, anon, authenticated;
grant execute on function permitir_intento(text, integer, integer) to service_role;
grant select, insert, delete on public.intentos_apartar to service_role;

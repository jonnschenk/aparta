create table if not exists public.cobros_push (
  pn_id      text primary key,
  prenda_id  text not null references public.prendas (id),
  bloqueo_id uuid not null,
  creado_en  timestamptz not null default now()
);
create index if not exists cobros_push_bloqueo on public.cobros_push (bloqueo_id);
alter table public.cobros_push enable row level security;
grant select, insert on public.cobros_push to service_role;

create or replace function registrar_pago(
  p_cobro_id text,
  p_pago_id text,
  p_monto numeric,
  p_pagado_en timestamptz
)
returns text
language plpgsql
as $$
declare
  v_filas integer;
  v_prenda text;
  v_resultado text;
begin
  insert into pagos (pago_id, cobro_id, monto, pagado_en, resultado)
  values (p_pago_id, p_cobro_id, p_monto, p_pagado_en, 'pendiente')
  on conflict (pago_id) do nothing;
  get diagnostics v_filas = row_count;
  if v_filas = 0 then
    return 'duplicado';
  end if;

  select p.id into v_prenda
    from prendas p
   where p.cobro_id = p_cobro_id
      or exists (
           select 1 from cobros_push c
            where c.pn_id = p_cobro_id
              and c.prenda_id = p.id
              and c.bloqueo_id = p.bloqueo_id
         )
   limit 1;

  if v_prenda is null then
    v_resultado := 'cobro_desconocido';
  else
    update prendas
       set estado = 'apartada',
           pago_id = p_pago_id,
           bloqueada_hasta = null
     where id = v_prenda
       and estado = 'bloqueada'
       and anticipo <= p_monto;
    get diagnostics v_filas = row_count;

    if v_filas = 1 then
      v_resultado := 'apartada';
    elsif exists (select 1 from prendas where id = v_prenda and estado = 'bloqueada') then
      v_resultado := 'monto_insuficiente';
    else
      v_resultado := 'prenda_no_disponible';
    end if;
  end if;

  update pagos set resultado = v_resultado where pago_id = p_pago_id;
  return v_resultado;
end;
$$;

revoke execute on function registrar_pago(text, text, numeric, timestamptz) from public, anon, authenticated;
grant execute on function registrar_pago(text, text, numeric, timestamptz) to service_role;

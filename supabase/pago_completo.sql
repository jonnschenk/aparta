alter table public.prendas
  add column if not exists modo_pago text not null default 'anticipo',
  add column if not exists tipo_pago text,
  add column if not exists monto_cobro numeric(10,2),
  add column if not exists codigo_entrega text,
  add column if not exists entregada_en timestamptz;

alter table public.prendas drop constraint if exists prendas_modo_pago_check;
alter table public.prendas add constraint prendas_modo_pago_check
  check (modo_pago in ('anticipo', 'completo', 'ambos'));
alter table public.prendas drop constraint if exists prendas_tipo_pago_check;
alter table public.prendas add constraint prendas_tipo_pago_check
  check (tipo_pago is null or tipo_pago in ('anticipo', 'completo'));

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
  v_letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_codigo text := '';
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
    for i in 1..4 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;

    update prendas
       set estado = 'apartada',
           pago_id = p_pago_id,
           bloqueada_hasta = null,
           codigo_entrega = v_codigo
     where id = v_prenda
       and estado = 'bloqueada'
       and coalesce(monto_cobro, anticipo) <= p_monto;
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

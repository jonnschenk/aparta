-- Cada bloqueo de una prenda recibe su propio id (bloqueo_id).
-- /api/apartar lo usa para ligar el cobro y para liberar SOLO su bloqueo.
--
-- Cómo usarlo: Supabase → SQL Editor → pega todo esto → Run.
--
-- ANTES de correrlo, mira cómo está hoy tu función:
--   select pg_get_functiondef('apartar_prenda'::regproc);
-- Si tus parámetros no son (p_id text, p_minutos integer), ajusta el
-- "drop function" de abajo para que coincida, o quedarán dos versiones.

-- 1) La columna nueva.
alter table prendas add column if not exists bloqueo_id uuid;

-- 2) La función, ahora creando un bloqueo_id en cada bloqueo.
--    Se borra antes porque cambia lo que regresa.
drop function if exists apartar_prenda(text, integer);

create function apartar_prenda(p_id text, p_minutos integer)
returns setof prendas
language sql
as $$
  update prendas
     set estado          = 'bloqueada',
         bloqueada_hasta = now() + make_interval(mins => p_minutos),
         bloqueo_id      = gen_random_uuid(),
         cobro_id        = null           -- un bloqueo nuevo no hereda el cobro viejo
   where id = p_id
     and (
           estado = 'disponible'
        or (estado = 'bloqueada' and bloqueada_hasta < now())   -- bloqueo vencido
         )
  returning *;
$$;

-- 3) Solo tu servidor (clave secret) puede llamarla. Sin esto, cualquiera
--    con la clave pública del proyecto podría bloquear prendas.
revoke execute on function apartar_prenda(text, integer) from public, anon, authenticated;
grant  execute on function apartar_prenda(text, integer) to service_role;

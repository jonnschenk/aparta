-- Archivar prendas: el vendedor puede «eliminar» una prenda desde su panel.
--
-- Por dentro la fila NO se borra: se le pone la fecha en archivada_en. Las
-- tablas pagos y cobros_push apuntan a prendas, y borrar la fila rompería
-- el historial de pagos. Una prenda archivada desaparece del panel, su liga
-- /p/... da «no encontrada» y nadie la puede apartar.
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo esto → Run.
-- Se puede correr más de una vez sin problema.
--
-- Córrelo ANTES de publicar el código que lo usa: el panel y la página de
-- la prenda piden la columna archivada_en y, sin ella, fallan.
--
-- Para desarchivar una prenda a mano (cambia el id):
--   update prendas set archivada_en = null where id = 'libreta-zxni';

-- 1) La columna nueva. Vacía (null) = la prenda está activa; con fecha =
--    archivada desde ese momento. Las prendas que ya existen quedan activas.
alter table prendas add column if not exists archivada_en timestamptz;

-- 2) apartar_prenda, con la MISMA lógica de supabase/bloqueo_id.sql y un
--    solo cambio: "and archivada_en is null" en el where, para que una
--    prenda archivada nunca se pueda apartar (aunque alguien tenga su liga
--    abierta o llame a /api/apartar a mano).
--    "create or replace" la cambia sin borrarla: no hay ni un instante en
--    que /api/apartar se quede sin función. Mismos parámetros y mismo tipo
--    de regreso que la versión actual.
create or replace function apartar_prenda(p_id text, p_minutos integer)
returns setof prendas
language sql
as $$
  update prendas
     set estado          = 'bloqueada',
         bloqueada_hasta = now() + make_interval(mins => p_minutos),
         bloqueo_id      = gen_random_uuid(),
         cobro_id        = null           -- un bloqueo nuevo no hereda el cobro viejo
   where id = p_id
     and archivada_en is null             -- nunca una prenda archivada
     and (
           estado = 'disponible'
        or (estado = 'bloqueada' and bloqueada_hasta < now())   -- bloqueo vencido
         )
  returning *;
$$;

-- 3) Igual que antes: solo tu servidor (clave secret) puede llamarla. Sin
--    esto, cualquiera con la clave pública del proyecto podría bloquear
--    prendas.
revoke execute on function apartar_prenda(text, integer) from public, anon, authenticated;
grant  execute on function apartar_prenda(text, integer) to service_role;

-- 4) Para revisar que quedó bien (opcional):
--      select pg_get_functiondef('apartar_prenda'::regproc);
--    Debe incluir la línea "and archivada_en is null".

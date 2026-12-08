-- La tienda de cada vendedor: el nombre (y su Instagram) que ve el comprador
-- en la página de la prenda. Una fila por vendedor.
--
-- Cómo usarlo: Supabase → SQL Editor → pega todo esto → Run.

-- 1) La tabla.
--    vendedor_id es la llave: un vendedor tiene a lo más UNA tienda, y si el
--    usuario no existe en Supabase Auth, la base no deja crearla.
create table if not exists public.tiendas (
  vendedor_id uuid primary key references auth.users (id),
  nombre      text not null
              check (char_length(nombre) between 1 and 40),
  -- Sin @ y solo lo que Instagram permite en un usuario: letras, números,
  -- punto y guion bajo. Puede quedar vacío (null).
  instagram   text
              check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  creada_en   timestamptz not null default now()
);

-- 2) RLS (Row Level Security) encendido y SIN políticas: con la clave
--    pública nadie puede leer ni escribir esta tabla. Solo el servidor, que
--    usa la clave secreta (service_role), puede.
alter table public.tiendas enable row level security;

-- 3) Lo que el servidor necesita: leer (select), crear (insert) y cambiar
--    (update). El «upsert» del panel usa insert y update. No damos delete.
grant select, insert, update on public.tiendas to service_role;

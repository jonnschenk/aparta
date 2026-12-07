-- Cada prenda pertenece a un vendedor (un usuario de Supabase Auth).
alter table prendas add column if not exists vendedor_id uuid references auth.users(id);

-- Para encontrar rápido las prendas de un vendedor en su panel.
create index if not exists prendas_vendedor_id on prendas (vendedor_id);

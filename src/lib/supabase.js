import { createClient } from "@supabase/supabase-js";

// Cliente de Supabase SOLO para el servidor: usa la clave secret, que se salta
// las reglas de seguridad de la base. Nunca importes este archivo desde un
// componente con "use client".
let cliente = null;

export function obtenerSupabase() {
  const url = process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SECRET_KEY;

  if (!url || !clave) {
    throw new Error("Faltan SUPABASE_URL o SUPABASE_SECRET_KEY");
  }

  if (!cliente) {
    cliente = createClient(url, clave, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cliente;
}

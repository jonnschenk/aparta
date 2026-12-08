import { obtenerSupabase } from "./supabase";

// La tienda de un vendedor. Solo para el servidor (usa la clave secreta).
// Regresa { nombre, instagram }, undefined si todavía no tiene tienda, o
// null si falló la consulta (así quien llama distingue «no hay» de «error»).
export async function leerTienda(vendedorId) {
  if (!vendedorId) return undefined;
  try {
    const { data, error } = await obtenerSupabase()
      .from("tiendas")
      .select("nombre, instagram")
      .eq("vendedor_id", vendedorId)
      .maybeSingle();
    if (error) {
      console.error("No pude leer la tienda:", error.message);
      return null;
    }
    return data ?? undefined;
  } catch (error) {
    console.error("No pude leer la tienda:", error.message);
    return null;
  }
}

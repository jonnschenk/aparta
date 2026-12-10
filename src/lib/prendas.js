// Un bloqueo que ya venció cuenta como disponible: la prenda se libera sola
// cuando pasa bloqueada_hasta, aunque la base todavía diga "bloqueada".
export function estadoVigente({ estado, bloqueada_hasta }) {
  const vencida =
    estado === "bloqueada" &&
    bloqueada_hasta &&
    new Date(bloqueada_hasta) < new Date();
  return vencida ? "disponible" : estado;
}

// ---------- Cómo se puede pagar una prenda ----------
// modo_pago (lo elige el vendedor al publicar): "anticipo", "completo" o
// "ambos". tipo_pago (lo elige el comprador al tocar un botón): "anticipo"
// o "completo". La base guarda los dos y revisa que solo tengan estos
// valores (supabase/pago_completo.sql).
export const MODOS_PAGO = ["anticipo", "completo", "ambos"];
export const TIPOS_PAGO = ["anticipo", "completo"];

// ¿Esta prenda deja pagar de esta forma? Una prenda vieja, de antes de
// pago_completo.sql, no trae modo_pago: cuenta como «solo anticipo», que
// era lo único que existía.
export function permiteTipo(modoPago, tipo) {
  const modo = modoPago ?? "anticipo";
  return modo === "ambos" || modo === tipo;
}

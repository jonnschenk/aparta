// Un bloqueo que ya venció cuenta como disponible: la prenda se libera sola
// cuando pasa bloqueada_hasta, aunque la base todavía diga "bloqueada".
export function estadoVigente({ estado, bloqueada_hasta }) {
  const vencida =
    estado === "bloqueada" &&
    bloqueada_hasta &&
    new Date(bloqueada_hasta) < new Date();
  return vencida ? "disponible" : estado;
}

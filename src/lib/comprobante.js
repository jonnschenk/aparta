// El comprobante de pago guardado en el navegador del comprador
// (localStorage), para mostrárselo otra vez si vuelve a abrir la liga.
// Todo va envuelto en try/catch: en modo privado, con el almacenamiento
// lleno o bloqueado, localStorage lanza errores, y eso nunca debe romper
// la página; simplemente no se guarda.

const PREFIJO = "aparta:comprobante:";

function clave(prendaId) {
  return `${PREFIJO}${prendaId}`;
}

export function guardarComprobante(prendaId, comprobante) {
  try {
    localStorage.setItem(clave(prendaId), JSON.stringify(comprobante));
  } catch {
    // Sin almacenamiento: el comprador aún ve su comprobante en pantalla.
  }
}

// El texto tal cual (o null). Se regresa el texto y no el objeto porque
// useSyncExternalStore necesita un valor que no cambie si nada cambió (dos
// textos iguales son iguales; dos objetos leídos por separado, no).
export function leerComprobanteGuardado(prendaId) {
  try {
    return localStorage.getItem(clave(prendaId));
  } catch {
    return null;
  }
}

// Avisa si otra pestaña cambió el almacenamiento.
export function suscribirComprobante(avisar) {
  window.addEventListener("storage", avisar);
  return () => window.removeEventListener("storage", avisar);
}

// Convierte el texto guardado en comprobante, solo si tiene la forma
// correcta y es de ESTE pago (misma huella que manda el servidor).
export function interpretarComprobante(texto, huellaPago) {
  if (!texto || !huellaPago) return null;
  try {
    const datos = JSON.parse(texto);
    if (
      datos &&
      datos.huella === huellaPago &&
      typeof datos.codigo === "string" &&
      (datos.tipo === "anticipo" || datos.tipo === "completo") &&
      Number.isFinite(datos.monto)
    ) {
      return datos;
    }
  } catch {
    // Texto dañado: como si no hubiera nada.
  }
  return null;
}

// «9 de diciembre de 2026, 14:05», siempre en hora del centro de México,
// para que el comprador y el vendedor vean la misma hora.
export function fechaYHora(fechaIso) {
  if (!fechaIso) return "";
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-MX", {
    timeZone: "America/Mexico_City",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

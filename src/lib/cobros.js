// Piezas que comparten /api/apartar (cobro con QR) y /api/notificar (cobro
// por notificación push). Solo para el servidor.

import { createHash } from "node:crypto";

// El concepto que se manda a Pey, solo con caracteres «seguros»: sin
// acentos (á -> a, ñ -> n) y sin nada que no sea letra, número, espacio,
// punto, coma o guion. No sabemos si CoDi acepta acentos en el concepto, y
// un carácter raro podría hacer que rechacen el cobro. Máximo 40.
export function conceptoSeguro(texto) {
  return texto
    .normalize("NFD") // separa cada letra de su acento: "ñ" -> "n" + "~"
    .replace(/[̀-ͯ]/g, "") // quita los acentos sueltos
    .replace(/[^A-Za-z0-9 .,-]/g, "") // quita todo lo demás
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim();
}

// La IP de quien llama. En Vercel, x-forwarded-for lo pone Vercel mismo (no
// el navegador), y el primer valor de la lista es la IP real del visitante.
// Si no viene, probamos x-real-ip; si tampoco, todos cuentan como una sola.
export function obtenerIp(request) {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) {
    const primera = reenviada.split(",")[0].trim();
    if (primera) return primera;
  }
  return request.headers.get("x-real-ip") ?? "desconocida";
}

// Una «huella» corta del folio (pago_id): los primeros 16 caracteres de su
// SHA-256. La página pública de la prenda la manda al navegador para que
// este reconozca SU comprobante guardado sin que el folio mismo salga en
// la página: con la huella no se puede adivinar el folio ni el código.
// Si alguien más aparta la prenda después (por ejemplo, tras reiniciar la
// demo), la huella cambia y el comprobante viejo ya no se muestra.
export function huellaDePago(pagoId) {
  if (!pagoId) return null;
  return createHash("sha256").update(String(pagoId)).digest("hex").slice(0, 16);
}

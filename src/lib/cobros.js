// Piezas que comparten /api/apartar (cobro con QR) y /api/notificar (cobro
// por notificación push). Solo para el servidor.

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

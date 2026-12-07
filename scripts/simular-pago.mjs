// Simula el aviso de Pey ("se recibió un pago") para el cobro que tiene ahora la prenda.
// SOLO PARA PRUEBAS: escribe en tu base de datos real como si alguien hubiera pagado.
//
// Uso:  node --env-file=.env.local scripts/simular-pago.mjs
//       node --env-file=.env.local scripts/simular-pago.mjs 0.001   (monto distinto)
//       PRENDA_ID=otra-prenda node --env-file=.env.local scripts/simular-pago.mjs
import { Webhook } from "standardwebhooks";

const secreto = process.env.PEY_WEBHOOK_SECRET;
const urlSupabase = process.env.SUPABASE_URL;
const claveSupabase = process.env.SUPABASE_SECRET_KEY;
const urlWebhook = process.env.URL_WEBHOOK ?? "http://localhost:3000/api/webhook";
const prendaId = process.env.PRENDA_ID ?? "camiseta-negra";

if (!secreto || !urlSupabase || !claveSupabase) {
  console.error("Faltan PEY_WEBHOOK_SECRET, SUPABASE_URL o SUPABASE_SECRET_KEY.");
  process.exit(1);
}

// 1) ¿Qué cobro tiene ahora la prenda?
const consulta = await fetch(
  `${urlSupabase}/rest/v1/prendas?id=eq.${encodeURIComponent(prendaId)}&select=cobro_id,anticipo,estado`,
  { headers: { apikey: claveSupabase } }
);
const [prenda] = await consulta.json();

if (!prenda?.cobro_id) {
  console.error(`La prenda "${prendaId}" no existe o no tiene un cobro vigente. Toca Apartar primero.`);
  process.exit(1);
}
console.log("Prenda:", prendaId, "|", prenda.estado, "| cobro:", prenda.cobro_id);

// 2) Armar el aviso, firmarlo con tu secreto y enviarlo.
const monto = process.argv[2] ? Number(process.argv[2]) : Number(prenda.anticipo);
const evento = {
  type: "codi.qr.payment_received",
  amount: monto,
  codiQrId: prenda.cobro_id,
  concept: "Aparta: SIMULADO",
  numRef: "1",
  datePaid: Math.floor(Date.now() / 1000),
  transactionId: "simulado-" + Date.now(),
};
const cuerpo = JSON.stringify(evento);
const id = "msg_" + Date.now();
const marca = new Date();
const firma = new Webhook(secreto).sign(id, marca, cuerpo);

const respuesta = await fetch(urlWebhook, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "webhook-id": id,
    "webhook-timestamp": String(Math.floor(marca.getTime() / 1000)),
    "webhook-signature": firma,
  },
  body: cuerpo,
});
console.log("Respuesta del webhook:", respuesta.status, await respuesta.text());

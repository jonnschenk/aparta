// Simula el aviso de Pey ("se recibió un pago") para el cobro que tiene ahora la prenda.
// SOLO PARA PRUEBAS: escribe en tu base de datos real como si alguien hubiera pagado.
//
// Uso:  node --env-file=.env.local scripts/simular-pago.mjs
//       node --env-file=.env.local scripts/simular-pago.mjs 0.001   (monto distinto)
//       PRENDA_ID=otra-prenda node --env-file=.env.local scripts/simular-pago.mjs
//       TIPO=pn node --env-file=.env.local scripts/simular-pago.mjs   (pago por notificación push)
import { Webhook } from "standardwebhooks";

const secreto = process.env.PEY_WEBHOOK_SECRET;
const urlSupabase = process.env.SUPABASE_URL;
const claveSupabase = process.env.SUPABASE_SECRET_KEY;
const urlWebhook = process.env.URL_WEBHOOK ?? "http://localhost:3000/api/webhook";
const prendaId = process.env.PRENDA_ID ?? "camiseta-negra";
// Sin TIPO: pago de QR (como siempre). TIPO=pn: pago de notificación push.
const tipo = (process.env.TIPO ?? "qr").toLowerCase();
if (tipo !== "qr" && tipo !== "pn") {
  console.error('TIPO solo puede ser "pn" (o no ponerlo, para QR).');
  process.exit(1);
}

if (!secreto || !urlSupabase || !claveSupabase) {
  console.error("Faltan PEY_WEBHOOK_SECRET, SUPABASE_URL o SUPABASE_SECRET_KEY.");
  process.exit(1);
}

const encabezados = { apikey: claveSupabase, Authorization: `Bearer ${claveSupabase}` };

// 1) ¿Qué cobro tiene ahora la prenda?
const consulta = await fetch(
  `${urlSupabase}/rest/v1/prendas?id=eq.${encodeURIComponent(prendaId)}&select=cobro_id,anticipo,monto_cobro,tipo_pago,estado,bloqueo_id`,
  { headers: encabezados }
);
const [prenda] = await consulta.json();

if (!prenda?.cobro_id) {
  console.error(`La prenda "${prendaId}" no existe o no tiene un cobro vigente. Toca Apartar primero.`);
  process.exit(1);
}
console.log(
  "Prenda:", prendaId, "|", prenda.estado, "|", prenda.tipo_pago ?? "anticipo",
  "| cobro:", prenda.cobro_id
);

// Sin monto en la línea de comandos: lo que se cobró (monto_cobro: anticipo
// o precio). El respaldo en anticipo es para cobros de antes del cambio.
const monto = process.argv[2]
  ? Number(process.argv[2])
  : Number(prenda.monto_cobro ?? prenda.anticipo);
let evento;

if (tipo === "pn") {
  // 2a) La última notificación push del bloqueo vigente de la prenda.
  const consultaPush = await fetch(
    `${urlSupabase}/rest/v1/cobros_push?bloqueo_id=eq.${encodeURIComponent(prenda.bloqueo_id ?? "")}` +
      `&select=pn_id&order=creado_en.desc&limit=1`,
    { headers: encabezados }
  );
  const [push] = consultaPush.ok ? await consultaPush.json() : [];
  if (!prenda.bloqueo_id || !push?.pn_id) {
    console.error(`La prenda "${prendaId}" no tiene una notificación push en su bloqueo vigente. Toca "Mandarme el cobro" primero.`);
    process.exit(1);
  }
  console.log("Notificación push:", push.pn_id);

  evento = {
    type: "codi.pn.payment_received",
    amount: monto,
    transactionId: push.pn_id,
    concept: "Aparta: SIMULADO",
    numRef: "1",
    datePaid: Math.floor(Date.now() / 1000),
    metadata: { prendaId, bloqueoId: prenda.bloqueo_id },
  };
} else {
  // 2b) Pago de QR, como siempre.
  evento = {
    type: "codi.qr.payment_received",
    amount: monto,
    codiQrId: prenda.cobro_id,
    concept: "Aparta: SIMULADO",
    numRef: "1",
    datePaid: Math.floor(Date.now() / 1000),
    transactionId: "simulado-" + Date.now(),
  };
}

// 3) Firmar el aviso con tu secreto y enviarlo.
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

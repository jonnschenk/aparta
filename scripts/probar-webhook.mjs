// Simula avisos de Pey firmados con tu PEY_WEBHOOK_SECRET.
// Uso: node --env-file=.env.local scripts/probar-webhook.mjs
import { Webhook } from "standardwebhooks";

const secreto = process.env.PEY_WEBHOOK_SECRET;
if (!secreto) {
  console.error("Falta PEY_WEBHOOK_SECRET en .env.local");
  process.exit(1);
}

const url = process.env.URL_WEBHOOK ?? "http://localhost:3000/api/webhook";
const wh = new Webhook(secreto);

const evento = {
  type: "codi.qr.payment_received",
  amount: 0.01,
  codiQrId: "prueba-local",
  concept: "Aparta: prueba",
  numRef: "1",
  datePaid: Math.floor(Date.now() / 1000),
  transactionId: "tx-prueba-" + Date.now(),
};
const cuerpo = JSON.stringify(evento);

async function enviar(nombre, id, firmarCon) {
  const marca = new Date();
  const firma = firmarCon.sign(id, marca, cuerpo);
  const respuesta = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(marca.getTime() / 1000)),
      "webhook-signature": firma,
    },
    body: cuerpo,
  });
  console.log(nombre.padEnd(34), "->", respuesta.status, await respuesta.text());
}

await enviar("1) aviso valido", "msg_1", wh);
await enviar("2) el mismo pago otra vez", "msg_2", wh);
await enviar(
  "3) firma falsa",
  "msg_3",
  new Webhook("whsec_" + Buffer.from("otro-secreto-distinto").toString("base64"))
);

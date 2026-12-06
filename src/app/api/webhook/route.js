import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";

// TEMPORAL: lista en memoria de pagos ya vistos. Se pierde al reiniciar el
// servidor y no se comparte entre instancias. Cuando tengamos base de datos,
// esta revision se hace ahi.
const pagosProcesados = new Set();

export async function POST(request) {
  const secreto = process.env.PEY_WEBHOOK_SECRET;
  if (!secreto) {
    return NextResponse.json(
      { error: "Falta PEY_WEBHOOK_SECRET en .env.local" },
      { status: 500 }
    );
  }

  // La firma se calcula sobre el texto EXACTO que llego, asi que lo leemos
  // como texto y NO como JSON antes de verificar.
  const cuerpo = await request.text();
  const encabezados = Object.fromEntries(request.headers);

  let evento;
  try {
    evento = new Webhook(secreto).verify(cuerpo, encabezados);
  } catch {
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  if (evento.type !== "codi.qr.payment_received") {
    // Otro tipo de aviso: lo aceptamos pero no hacemos nada con el.
    return NextResponse.json({ recibido: true, ignorado: evento.type });
  }

  // Un mismo QR puede pagarse mas de una vez; cada pago trae su propio
  // transactionId. Con el evitamos procesar dos veces el mismo pago.
  if (pagosProcesados.has(evento.transactionId)) {
    return NextResponse.json({ recibido: true, duplicado: true });
  }
  pagosProcesados.add(evento.transactionId);

  console.log("Pago recibido:", {
    codiQrId: evento.codiQrId,
    transactionId: evento.transactionId,
    amount: evento.amount,
    datePaid: evento.datePaid,
  });

  // PENDIENTE: aqui marcaremos la prenda como apartada en la base de datos.

  return NextResponse.json({ recibido: true });
}

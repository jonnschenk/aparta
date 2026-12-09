import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import { obtenerSupabase } from "../../../lib/supabase";

export async function POST(request) {
  const secreto = process.env.PEY_WEBHOOK_SECRET;
  if (!secreto) {
    return NextResponse.json(
      { error: "Falta PEY_WEBHOOK_SECRET" },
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

  // Dos tipos de aviso de pago: por QR y por notificación push. Cada uno
  // dice de qué cobro es de forma distinta:
  //  - QR:   codiQrId es el id del QR (el que guardamos en prendas.cobro_id).
  //  - Push: no trae codiQrId; usamos transactionId, que suponemos que es el
  //          mismo que nos dio Pey al mandar la notificación (cobros_push.pn_id).
  const esQr = evento.type === "codi.qr.payment_received";
  const esPush = evento.type === "codi.pn.payment_received";
  if (!esQr && !esPush) {
    // Otro tipo de aviso: lo aceptamos pero no hacemos nada con el.
    return NextResponse.json({ recibido: true, ignorado: evento.type });
  }

  const { codiQrId, transactionId, amount, datePaid } = evento;

  if (esPush) {
    // Para confirmar con el primer pago real qué trae el aviso push: todas
    // sus claves, pero solo los valores que no son datos personales.
    console.log("Aviso push recibido:", {
      claves: Object.keys(evento),
      type: evento.type,
      amount,
      transactionId,
      datePaid,
      concept: evento.concept,
      numRef: evento.numRef,
      metadata: evento.metadata,
    });
  }

  const cobroId = esPush ? transactionId : codiQrId;
  if (
    typeof cobroId !== "string" ||
    typeof transactionId !== "string" ||
    typeof amount !== "number"
  ) {
    return NextResponse.json({ error: "Aviso incompleto" }, { status: 400 });
  }

  let supabase;
  try {
    supabase = obtenerSupabase();
  } catch {
    return NextResponse.json(
      { error: "Falta configurar Supabase" },
      { status: 500 }
    );
  }

  // La base de datos decide todo en una sola operacion: si el pago ya estaba
  // registrado, si la prenda sigue bloqueada con ese cobro y si el monto alcanza.
  const pagadoEn =
    typeof datePaid === "number" ? new Date(datePaid * 1000).toISOString() : null;

  const { data: resultado, error } = await supabase.rpc("registrar_pago", {
    p_cobro_id: cobroId,
    p_pago_id: transactionId,
    p_monto: amount,
    p_pagado_en: pagadoEn,
  });

  if (error) {
    // Respondemos 500 para que, si Pey reintenta, el pago se vuelva a intentar.
    // Es seguro repetirlo: un mismo pago nunca se aplica dos veces.
    console.error("registrar_pago falló:", error.message);
    return NextResponse.json({ error: "No pude registrar el pago" }, { status: 500 });
  }

  console.log("Pago recibido:", {
    via: esPush ? "push" : "qr",
    cobroId,
    transactionId,
    amount,
    resultado,
  });

  return NextResponse.json({ recibido: true, resultado });
}

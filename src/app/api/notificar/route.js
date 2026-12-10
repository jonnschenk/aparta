import { NextResponse } from "next/server";
import { obtenerSupabase } from "../../../lib/supabase";
import { conceptoSeguro, obtenerIp } from "../../../lib/cobros";

// Manda el cobro CoDi como NOTIFICACIÓN PUSH a la app del banco del
// comprador. Sirve cuando abre la liga en su celular y no puede escanear un
// QR que está en su propia pantalla. Es el mismo cobro (misma prenda, mismo
// bloqueo, mismo monto); solo cambia cómo le llega.

const PEY_PN_URL = "https://api.pey.mx/codi/pn";

// Límite por conexión: una cuenta aparte de la de apartar ("push:" + IP).
const MAX_INTENTOS = 5;
const VENTANA_MINUTOS = 10;

// Máximo de notificaciones por bloqueo (cada una es un cobro real en Pey).
const MAX_POR_BLOQUEO = 3;

// La notificación dura mínimo 6 minutos (lo exige Pey). Si al bloqueo le
// quedan menos de 7, no mandamos: la notificación sobreviviría al bloqueo y
// alguien podría pagar una prenda que ya se liberó.
const MIN_SEGUNDOS_BLOQUEO = 7 * 60;
const MIN_EXPIRACION = 360;
const MAX_EXPIRACION = 600;

function json(cuerpo, status = 200, headers) {
  return NextResponse.json(cuerpo, { status, headers });
}

// Solo los últimos 2 dígitos, para los registros. Nunca el número completo.
function telefonoOculto(telefono) {
  return `********${telefono.slice(-2)}`;
}

// Mensaje en español según cómo falló Pey.
function mensajeDeError(status, tipo) {
  if (status === 400) {
    return "Revisa que ese número tenga CoDi activo en su app bancaria.";
  }
  if (status === 429) {
    return "Se mandaron muchos cobros seguidos. Espera un minuto e intenta otra vez.";
  }
  if (status === 503 || status === 500) {
    return "El servicio de cobros no responde. Intenta en un momento o escanea el QR.";
  }
  console.error("Pey /codi/pn respondió algo inesperado:", status, tipo);
  return "No pude mandar el cobro. Intenta otra vez o escanea el QR.";
}

export async function POST(request) {
  const apiKey = process.env.PEY_API_KEY;
  if (!apiKey) {
    return json({ error: "Falta configurar los cobros." }, 500);
  }

  let supabase;
  try {
    supabase = obtenerSupabase();
  } catch {
    return json({ error: "Falta configurar la base de datos." }, 500);
  }

  // 0) ¿Esta conexión ya mandó demasiadas? La misma función de la base que
  //    usa /api/apartar, pero con "push:" delante: así es otra cuenta.
  const { data: permitido, error: errorLimite } = await supabase.rpc(
    "permitir_intento",
    { p_ip: `push:${obtenerIp(request)}`, p_max: MAX_INTENTOS, p_minutos: VENTANA_MINUTOS }
  );
  if (errorLimite) {
    console.error("permitir_intento (push) falló:", errorLimite.message);
    return json({ error: "No pude revisar el límite de intentos." }, 500);
  }
  if (permitido === false) {
    return json(
      { error: "Hiciste muchos intentos seguidos. Espera unos minutos." },
      429,
      { "Retry-After": String(VENTANA_MINUTOS * 60) }
    );
  }

  // 1) Qué cobro y a qué número. Del navegador solo aceptamos esto.
  let cobroId, telefono;
  try {
    ({ cobroId, telefono } = await request.json());
  } catch {
    return json({ error: "Petición inválida." }, 400);
  }
  if (typeof cobroId !== "string" || !cobroId || cobroId.length > 100) {
    return json({ error: "Falta el cobro." }, 400);
  }
  // Quitamos espacios y guiones: "55 1234-5678" -> "5512345678".
  const numero = typeof telefono === "string" ? telefono.replace(/[\s-]/g, "") : "";
  if (!/^\d{10}$/.test(numero)) {
    return json({ error: "Escribe tu número de celular a 10 dígitos." }, 400);
  }

  // 2) La prenda de ESE cobro, todavía bloqueada y con el bloqueo vigente.
  const { data: prenda, error: errorPrenda } = await supabase
    .from("prendas")
    .select("id, nombre, anticipo, monto_cobro, tipo_pago, bloqueo_id, bloqueada_hasta")
    .eq("cobro_id", cobroId)
    .eq("estado", "bloqueada")
    .gt("bloqueada_hasta", new Date().toISOString())
    .maybeSingle();
  if (errorPrenda) {
    console.error("notificar: no pude leer la prenda:", errorPrenda.message);
    return json({ error: "No pude consultar el cobro." }, 500);
  }
  if (!prenda || !prenda.bloqueo_id) {
    return json({ error: "Este cobro ya no está vigente." }, 409);
  }

  const segundosBloqueo = Math.floor(
    (new Date(prenda.bloqueada_hasta).getTime() - Date.now()) / 1000
  );
  if (segundosBloqueo < MIN_SEGUNDOS_BLOQUEO) {
    return json({ error: "Queda poco tiempo: vuelve atrás y aparta otra vez." }, 409);
  }

  // 3) ¿Cuántas notificaciones lleva este bloqueo? (head: true = solo contar)
  const { count, error: errorCuenta } = await supabase
    .from("cobros_push")
    .select("pn_id", { count: "exact", head: true })
    .eq("bloqueo_id", prenda.bloqueo_id);
  if (errorCuenta) {
    console.error("notificar: no pude contar cobros_push:", errorCuenta.message);
    return json({ error: "No pude mandar el cobro." }, 500);
  }
  if ((count ?? 0) >= MAX_POR_BLOQUEO) {
    return json(
      { error: "Ya te mandamos el cobro varias veces. Revisa tu app del banco o escanea el QR." },
      429
    );
  }

  // 4) Pedirle a Pey la notificación. Dura lo que le queda al bloqueo menos
  //    1 minuto, con máximo 10 y mínimo 6 minutos.
  const expiration = Math.max(
    MIN_EXPIRACION,
    Math.min(MAX_EXPIRACION, segundosBloqueo - 60)
  );

  let respuesta;
  try {
    respuesta = await fetch(PEY_PN_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // De la base, nunca del navegador: lo que se guardó al crear el
        // cobro (anticipo o precio). El respaldo en anticipo cubre una fila
        // que, por algo raro, no tuviera monto_cobro.
        amount: Number(prenda.monto_cobro ?? prenda.anticipo),
        phoneNumber: numero,
        concept: conceptoSeguro(
          `${prenda.tipo_pago === "completo" ? "Pago" : "Anticipo"} ${prenda.nombre}`
        ),
        expiration,
        numRef: "1",
        metadata: { prendaId: prenda.id, bloqueoId: prenda.bloqueo_id },
      }),
    });
  } catch {
    console.error("notificar: no pude conectarme con Pey", telefonoOculto(numero));
    return json(
      { error: "No pude conectarme con el servicio de cobros. Intenta otra vez o escanea el QR." },
      502
    );
  }

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || typeof datos?.transactionId !== "string") {
    console.error("notificar: Pey rechazó la notificación:", {
      status: respuesta.status,
      tipo: datos?.error?.type ?? null,
      telefono: telefonoOculto(numero),
    });
    return json(
      { error: mensajeDeError(respuesta.status, datos?.error?.type) },
      502
    );
  }

  // 5) Anotar a qué prenda y a qué bloqueo pertenece esta notificación. El
  //    webhook la usa para saber qué prenda apartar cuando llegue el pago.
  //    El teléfono NO se guarda.
  const { error: errorGuardar } = await supabase.from("cobros_push").insert({
    pn_id: datos.transactionId,
    prenda_id: prenda.id,
    bloqueo_id: prenda.bloqueo_id,
  });
  if (errorGuardar) {
    // La notificación ya salió, pero sin esta fila el pago no se ligaría a
    // la prenda. Mejor avisar que no la acepte.
    console.error("notificar: no pude guardar cobros_push:", errorGuardar.message, {
      pnId: datos.transactionId,
      prendaId: prenda.id,
    });
    return json(
      { error: "Algo falló al registrar el cobro. Si te llegó, no lo aceptes: escanea el QR." },
      500
    );
  }

  console.log("Notificación push enviada:", {
    pnId: datos.transactionId,
    prendaId: prenda.id,
    expiration,
    telefono: telefonoOculto(numero),
  });

  return json({ enviado: true });
}

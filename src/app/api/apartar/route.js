import { NextResponse } from "next/server";
import { obtenerSupabase } from "../../../lib/supabase";

const PEY_QR_URL = "https://api.pey.mx/codi/qr";
// El QR vive 10 minutos, pero la prenda se guarda 12: así nadie más puede
// apartarla mientras el QR todavía se puede pagar (el QR se crea unos
// segundos después del bloqueo y algunos pagos avisan con retraso).
const SEGUNDOS_DEL_QR = 10 * 60; // Pey exige mínimo 360
const MINUTOS_DE_BLOQUEO = 12;
// Límite de intentos por conexión: cada intento bloquea la prenda y puede
// crear un cobro real, así que una misma IP solo puede intentar 5 veces cada
// 10 minutos. Cuentan todos los intentos, también los que terminan en 409.
const MAX_INTENTOS = 5;
const VENTANA_MINUTOS = 10;

// La IP de quien llama. En Vercel, x-forwarded-for lo pone Vercel mismo (no
// el navegador), y el primer valor de la lista es la IP real del visitante.
// Si no viene, probamos x-real-ip; si tampoco, todos cuentan como una sola.
function obtenerIp(request) {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) {
    const primera = reenviada.split(",")[0].trim();
    if (primera) return primera;
  }
  return request.headers.get("x-real-ip") ?? "desconocida";
}

// El concepto que se manda a Pey, solo con caracteres «seguros»: sin
// acentos (á -> a, ñ -> n) y sin nada que no sea letra, número, espacio,
// punto, coma o guion. No sabemos si CoDi acepta acentos en el concepto, y
// un carácter raro podría hacer que rechacen el cobro. Máximo 40.
function conceptoSeguro(texto) {
  return texto
    .normalize("NFD") // separa cada letra de su acento: "ñ" -> "n" + "~"
    .replace(/[\u0300-\u036f]/g, "") // quita los acentos sueltos
    .replace(/[^A-Za-z0-9 .,-]/g, "") // quita todo lo demás
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim();
}

// Si algo falla despues de bloquear, devolvemos la prenda a "disponible".
// Solo si el bloqueo sigue siendo NUESTRO (mismo bloqueo_id): asi nunca
// soltamos por error el bloqueo de otra persona.
async function liberar(supabase, prendaId, bloqueoId) {
  await supabase
    .from("prendas")
    .update({
      estado: "disponible",
      bloqueada_hasta: null,
      cobro_id: null,
      bloqueo_id: null,
    })
    .eq("id", prendaId)
    .eq("bloqueo_id", bloqueoId);
}

export async function POST(request) {
  const apiKey = process.env.PEY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Falta PEY_API_KEY" },
      { status: 500 }
    );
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

  // 0) ¿Esta conexión ya hizo demasiados intentos? La base lo cuenta y, si
  //    aún puede, anota este intento, todo en una sola operación.
  const { data: permitido, error: errorLimite } = await supabase.rpc(
    "permitir_intento",
    { p_ip: obtenerIp(request), p_max: MAX_INTENTOS, p_minutos: VENTANA_MINUTOS }
  );
  if (errorLimite) {
    console.error("permitir_intento falló:", errorLimite.message);
    return NextResponse.json(
      { error: "No pude revisar el límite de intentos" },
      { status: 500 }
    );
  }
  if (permitido === false) {
    return NextResponse.json(
      { error: "Demasiados intentos. Espera unos minutos." },
      { status: 429, headers: { "Retry-After": String(VENTANA_MINUTOS * 60) } }
    );
  }

  // 1) Que prenda quieren apartar. Del navegador solo aceptamos el id.
  let prendaId;
  try {
    ({ prendaId } = await request.json());
  } catch {
    return NextResponse.json({ error: "Petición inválida" }, { status: 400 });
  }
  if (typeof prendaId !== "string" || prendaId.length === 0 || prendaId.length > 100) {
    return NextResponse.json({ error: "Falta la prenda" }, { status: 400 });
  }

  // 2) Bloquear la prenda. La funcion de la base lo hace en UNA sola
  //    operacion: si dos personas llegan a la vez, solo una gana.
  const { data: bloqueo, error: errorBloqueo } = await supabase.rpc(
    "apartar_prenda",
    { p_id: prendaId, p_minutos: MINUTOS_DE_BLOQUEO }
  );
  if (errorBloqueo) {
    return NextResponse.json(
      { error: "No pude consultar la prenda" },
      { status: 500 }
    );
  }
  if (!bloqueo || bloqueo.length === 0) {
    return NextResponse.json(
      { error: "Esta prenda ya no está disponible" },
      { status: 409 }
    );
  }
  const prenda = bloqueo[0];

  // Cada bloqueo trae su propio id (lo crea apartar_prenda). Si no viene,
  // la base no tiene el cambio de supabase/bloqueo_id.sql.
  if (!prenda.bloqueo_id) {
    console.error("apartar_prenda no regresó bloqueo_id: corre supabase/bloqueo_id.sql");
    return NextResponse.json(
      { error: "No pude apartar la prenda" },
      { status: 500 }
    );
  }

  // 3) Crear el cobro en Pey. El monto sale de la base de datos, nunca del navegador.
  let respuesta;
  try {
    respuesta = await fetch(PEY_QR_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Number(prenda.anticipo),
        concept: conceptoSeguro(`Anticipo ${prenda.nombre}`),
        expiration: SEGUNDOS_DEL_QR,
        numRef: "1",
      }),
    });
  } catch {
    await liberar(supabase, prenda.id, prenda.bloqueo_id);
    return NextResponse.json(
      { error: "No pude conectarme con Pey" },
      { status: 502 }
    );
  }

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos?.id || !datos?.qrString) {
    await liberar(supabase, prenda.id, prenda.bloqueo_id);
    return NextResponse.json(
      {
        error: "Pey rechazó el cobro",
        estado: respuesta.status,
        tipo: datos?.error?.type ?? null,
      },
      { status: 502 }
    );
  }

  // 4) Guardar que cobro pertenece a esta prenda (el webhook lo usara).
  //    Solo si el bloqueo sigue siendo nuestro y aun no tiene cobro.
  //    .select() hace que Supabase nos diga que filas cambio: si no cambio
  //    ninguna, el cobro NO quedo ligado aunque no haya "error".
  const { data: ligada, error: errorGuardar } = await supabase
    .from("prendas")
    .update({ cobro_id: datos.id })
    .eq("id", prenda.id)
    .eq("estado", "bloqueada")
    .eq("bloqueo_id", prenda.bloqueo_id)
    .is("cobro_id", null)
    .select("id");
  if (errorGuardar || !ligada || ligada.length === 0) {
    await liberar(supabase, prenda.id, prenda.bloqueo_id);
    return NextResponse.json(
      { error: "No pude guardar el cobro" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    cobroId: datos.id,
    qrString: datos.qrString,
    // El reloj de la pantalla muestra lo que dura el QR, no el bloqueo.
    segundosRestantes: SEGUNDOS_DEL_QR,
  });
}

import { NextResponse } from "next/server";
import { obtenerSupabase } from "../../../lib/supabase";
import { huellaDePago } from "../../../lib/cobros";

const SIN_CACHE = { "cache-control": "no-store" };

// La pantalla de pago pregunta aqui: "¿ya se pago MI cobro?".
//
// Cuando ya se pago, tambien responde los datos del comprobante, con el
// codigo de entrega. ¿Por que es seguro? Solo se puede preguntar con el
// cobroId, y ese id solo lo tiene el navegador que creo el cobro: lo
// recibio de /api/apartar y nunca sale en la pagina publica de la prenda
// ni en ningun otro lado. Quien abre la liga de la prenda no lo conoce, asi
// que no puede pedir el codigo de otra persona. Va con no-store para que
// ningun cache (del navegador, de Vercel o intermedio) guarde la respuesta.
export async function GET(request) {
  const cobroId = new URL(request.url).searchParams.get("cobroId");
  if (!cobroId || cobroId.length > 100) {
    return NextResponse.json(
      { error: "Falta el cobro" },
      { status: 400, headers: SIN_CACHE }
    );
  }

  let supabase;
  try {
    supabase = obtenerSupabase();
  } catch {
    return NextResponse.json(
      { error: "Falta configurar Supabase" },
      { status: 500, headers: SIN_CACHE }
    );
  }

  const { data, error } = await supabase
    .from("prendas")
    .select("estado, tipo_pago, monto_cobro, anticipo, codigo_entrega, pago_id")
    .eq("cobro_id", cobroId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "No pude consultar el cobro" },
      { status: 500, headers: SIN_CACHE }
    );
  }

  if (data?.estado !== "apartada") {
    return NextResponse.json({ pagado: false }, { headers: SIN_CACHE });
  }

  // La fecha y hora del pago, del registro del pago (la de Pey; si no
  // vino, cuando lo recibimos). Si no se pudiera leer, el comprobante
  // igual sale, sin fecha: el pago ya está hecho.
  let pagadoEn = null;
  if (data.pago_id) {
    const { data: pago, error: errorPago } = await supabase
      .from("pagos")
      .select("pagado_en, creado_en")
      .eq("pago_id", data.pago_id)
      .maybeSingle();
    if (errorPago) {
      console.error("estado: no pude leer el pago:", errorPago.message);
    }
    pagadoEn = pago?.pagado_en ?? pago?.creado_en ?? null;
  }

  return NextResponse.json(
    {
      pagado: true,
      tipo: data.tipo_pago ?? "anticipo",
      monto: Number(data.monto_cobro ?? data.anticipo),
      codigo: data.codigo_entrega ?? null,
      folio: data.pago_id ?? null,
      pagadoEn,
      // Para reconocer este comprobante si vuelve a abrir la liga.
      huella: huellaDePago(data.pago_id),
    },
    { headers: SIN_CACHE }
  );
}

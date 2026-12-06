import { NextResponse } from "next/server";
import { obtenerSupabase } from "../../../lib/supabase";

const SIN_CACHE = { "cache-control": "no-store" };

// La pantalla de pago pregunta aqui: "¿ya se pago MI cobro?".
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
    .select("estado")
    .eq("cobro_id", cobroId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "No pude consultar el cobro" },
      { status: 500, headers: SIN_CACHE }
    );
  }

  return NextResponse.json(
    { pagado: data?.estado === "apartada" },
    { headers: SIN_CACHE }
  );
}

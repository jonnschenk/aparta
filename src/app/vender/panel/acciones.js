"use server";

// Server actions del panel. En todas, el vendedor sale de la sesión
// verificada (obtenerVendedor), nunca de lo que mande el formulario, y los
// datos se escriben con la clave secreta filtrando SIEMPRE por vendedor_id.

import { redirect } from "next/navigation";
import { obtenerSupabase } from "../../../lib/supabase";
import { obtenerVendedor } from "../../../lib/sesion";
import { esVendedorDemo } from "../../../lib/demo";
import { estadoVigente } from "../../../lib/prendas";
import { validarTienda } from "../../../lib/validarTienda";

// ---------- Tienda ----------

// Crea o cambia la tienda del vendedor. Recibe el estado anterior
// (useActionState) y el FormData; si algo está mal, regresa los errores.
export async function guardarTienda(_estadoAnterior, formData) {
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }

  const textos = {
    nombre: String(formData.get("nombre") ?? "").slice(0, 100),
    instagram: String(formData.get("instagram") ?? "").slice(0, 100),
  };

  // La cuenta demo es compartida: nadie puede cambiarle la tienda, aunque
  // llame esta acción a mano sin pasar por el panel.
  if (esVendedorDemo(vendedor)) {
    return {
      errores: { general: "La cuenta de demostración no puede cambiar su tienda." },
      textos,
    };
  }
  const { valores, errores } = validarTienda(textos);
  if (Object.keys(errores).length > 0) {
    return { errores, textos };
  }

  // upsert = «inserta, y si ya existe una fila con este vendedor_id,
  // cámbiala». Así el mismo botón sirve para crear y para editar.
  const { error } = await obtenerSupabase()
    .from("tiendas")
    .upsert(
      { vendedor_id: vendedor.id, nombre: valores.nombre, instagram: valores.instagram },
      { onConflict: "vendedor_id" }
    );
  if (error) {
    console.error("No pude guardar la tienda:", error.message);
    return { errores: { general: "No pude guardar tu tienda. Intenta otra vez." }, textos };
  }

  // De vuelta al panel (sin ?editar), que se vuelve a cargar con la tienda.
  redirect("/vender/panel");
}

// ---------- Solo cuenta demo ----------

// La puerta de las herramientas demo: sin sesión, a la entrada; con una
// sesión que no es la demo, error. Esto corre aunque alguien llame la
// acción a mano, sin pasar por el botón.
async function soloCuentaDemo() {
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }
  if (!esVendedorDemo(vendedor)) {
    throw new Error("Solo la cuenta de demostración puede hacer esto.");
  }
  return vendedor;
}

// Simula que el comprador pagó el anticipo de una prenda que se está
// apartando. Usa la MISMA función de la base que el webhook de un pago
// real, así que la pantalla del comprador cambia sola a «Apartada».
export async function simularPago(formData) {
  const vendedor = await soloCuentaDemo();

  const prendaId = formData.get("prendaId");
  if (typeof prendaId !== "string" || !prendaId || prendaId.length > 100) {
    redirect("/vender/panel?aviso=pago");
  }

  const supabase = obtenerSupabase();

  // Del formulario solo viene el id; el cobro y el monto salen de la base,
  // y solo si la prenda es de ESTE vendedor.
  const { data: prenda, error } = await supabase
    .from("prendas")
    .select("estado, bloqueada_hasta, cobro_id, anticipo")
    .eq("id", prendaId)
    .eq("vendedor_id", vendedor.id)
    .maybeSingle();

  if (error || !prenda || estadoVigente(prenda) !== "bloqueada" || !prenda.cobro_id) {
    if (error) console.error("simularPago: no pude leer la prenda:", error.message);
    redirect("/vender/panel?aviso=pago");
  }

  const { data: resultado, error: errorPago } = await supabase.rpc("registrar_pago", {
    p_cobro_id: prenda.cobro_id,
    p_pago_id: `demo-${crypto.randomUUID()}`,
    p_monto: Number(prenda.anticipo),
    p_pagado_en: new Date().toISOString(),
  });
  if (errorPago) {
    console.error("simularPago: registrar_pago falló:", errorPago.message);
    redirect("/vender/panel?aviso=pago");
  }
  console.log("Pago simulado (demo):", { prendaId, resultado });

  redirect("/vender/panel");
}

// Deja TODAS las prendas de la cuenta demo como nuevas, para la siguiente
// prueba. El filtro por vendedor_id hace que nunca toque prendas de otros.
export async function reiniciarDemo() {
  const vendedor = await soloCuentaDemo();

  const { error } = await obtenerSupabase()
    .from("prendas")
    .update({
      estado: "disponible",
      bloqueada_hasta: null,
      cobro_id: null,
      pago_id: null,
      bloqueo_id: null,
    })
    .eq("vendedor_id", vendedor.id);
  if (error) {
    console.error("reiniciarDemo falló:", error.message);
    redirect("/vender/panel?aviso=reinicio");
  }

  redirect("/vender/panel");
}

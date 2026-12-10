"use server";

// Server actions del panel. En todas, el vendedor sale de la sesión
// verificada (obtenerVendedor), nunca de lo que mande el formulario, y los
// datos se escriben con la clave secreta filtrando SIEMPRE por vendedor_id.

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { obtenerSupabase } from "../../../lib/supabase";
import { obtenerVendedor } from "../../../lib/sesion";
import { esPrendaDeDemo, esVendedorDemo } from "../../../lib/demo";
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

// ---------- Eliminar (archivar) una prenda ----------

// Un bloqueo vencido solo se puede archivar si venció hace más de esto.
const MARGEN_PAGO_TARDIO_MS = 5 * 60 * 1000;

// «Eliminar» una prenda del vendedor. La fila NO se borra: se archiva
// (archivada_en), porque pagos y cobros_push apuntan a ella. Archivada,
// desaparece del panel, su liga da «no encontrada» y apartar_prenda la
// rechaza (supabase/archivar_prendas.sql).
export async function eliminarPrenda(formData) {
  // El vendedor sale de la sesión verificada, nunca del formulario.
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }

  // La cuenta demo es compartida: nadie puede quitarle prendas, aunque
  // llame esta acción a mano sin pasar por el panel. Se revisa por correo
  // (esVendedorDemo) y también por id (DEMO_VENDEDOR_ID), por si acaso.
  if (esVendedorDemo(vendedor) || esPrendaDeDemo(vendedor.id)) {
    redirect("/vender/panel?aviso=eliminarDemo");
  }

  const prendaId = formData.get("prendaId");
  if (typeof prendaId !== "string" || !prendaId || prendaId.length > 100) {
    redirect("/vender/panel?aviso=eliminar");
  }

  // ¿Por qué un bloqueo vencido solo se archiva pasados 5 minutos?
  // registrar_pago (el webhook) marca «apartada» cualquier prenda con
  // estado = 'bloqueada', sin mirar si el bloqueo ya venció. Un pago puede
  // avisar con retraso, justo después de que venció el bloqueo; si en ese
  // momento la prenda ya estuviera archivada, el pago caería en una prenda
  // que el vendedor ya no ve. Los 5 minutos dan tiempo a que llegue.
  //
  // Por la misma razón, al archivar la prenda también queda 'disponible' y
  // sin bloqueada_hasta: si aun así llegara un pago tardísimo,
  // registrar_pago ya no la encuentra 'bloqueada', no la aparta y anota el
  // pago como 'prenda_no_disponible' (cobro_id y bloqueo_id se conservan
  // para poder rastrearlo).
  //
  // Todo es UNA sola operación en la base: si alguien la está apartando en
  // este instante, solo una de las dos gana. .select("id") dice qué filas
  // cambió: si ninguna, no se archivó.
  const ahora = new Date();
  const limiteVencido = new Date(ahora.getTime() - MARGEN_PAGO_TARDIO_MS).toISOString();
  const { data: archivada, error } = await obtenerSupabase()
    .from("prendas")
    .update({
      archivada_en: ahora.toISOString(),
      estado: "disponible",
      bloqueada_hasta: null,
    })
    .eq("id", prendaId)
    .eq("vendedor_id", vendedor.id)
    .is("archivada_en", null)
    .or(
      `estado.eq.disponible,and(estado.eq.bloqueada,bloqueada_hasta.lt."${limiteVencido}")`
    )
    .select("id");

  if (error || !archivada || archivada.length === 0) {
    if (error) console.error("eliminarPrenda falló:", error.message);
    redirect("/vender/panel?aviso=eliminar");
  }

  redirect("/vender/panel");
}

// ---------- Confirmar la entrega con el código ----------

// Máximo de intentos por prenda: 5 cada 10 minutos. Con 31 letras posibles
// y 4 posiciones hay casi un millón de códigos; a 5 intentos cada 10
// minutos, adivinarlo tomaría años.
const MAX_INTENTOS_ENTREGA = 5;
const VENTANA_ENTREGA_MINUTOS = 10;

// «ab c7» -> «ABC7»: sin espacios y en mayúsculas, para comparar sin
// importar cómo lo escribió el vendedor.
function normalizarCodigo(texto) {
  return String(texto ?? "").replace(/\s+/g, "").toUpperCase();
}

// Compara dos textos tardando lo mismo coincidan o no (así el tiempo de
// respuesta no da pistas de cuántas letras acertaste).
function mismoCodigo(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// El vendedor escribe el código que le muestra el comprador al recibir la
// prenda. Si coincide con el de la base, la prenda queda entregada. Se usa
// con useActionState: recibe el estado anterior y regresa
// { ok } o { error }.
export async function confirmarEntrega(_estadoAnterior, formData) {
  // 1) ¿Quién confirma? Sale de la sesión verificada, nunca del formulario.
  //    Funciona igual para la cuenta demo.
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }

  const prendaId = formData.get("prendaId");
  if (typeof prendaId !== "string" || !prendaId || prendaId.length > 100) {
    return { error: "No encontré esa prenda." };
  }
  const codigo = normalizarCodigo(formData.get("codigo")).slice(0, 20);
  if (!codigo) {
    return { error: "Escribe el código que te muestra quien compra." };
  }

  const supabase = obtenerSupabase();

  // 2) La prenda, solo si es de ESTE vendedor. Se revisa ANTES de contar
  //    el intento: así nadie puede gastar los intentos de una prenda ajena
  //    y dejar a su vendedor sin poder confirmar.
  const { data: prenda, error } = await supabase
    .from("prendas")
    .select("estado, codigo_entrega, entregada_en")
    .eq("id", prendaId)
    .eq("vendedor_id", vendedor.id)
    .is("archivada_en", null)
    .maybeSingle();
  if (error) {
    console.error("confirmarEntrega: no pude leer la prenda:", error.message);
    return { error: "No pude revisar el código. Intenta otra vez." };
  }
  if (!prenda) {
    return { error: "No encontré esa prenda." };
  }
  if (prenda.entregada_en) {
    refresh();
    return { ok: true };
  }
  if (prenda.estado !== "apartada" || !prenda.codigo_entrega) {
    return { error: "Esta prenda no tiene un pago por entregar." };
  }

  // 3) ¿Quedan intentos? La misma función de la base que limita apartar,
  //    con otra cuenta: "entrega:" + id de la prenda. Cuenta cada intento,
  //    pero como el correcto termina la entrega, en la práctica son 5
  //    intentos fallidos cada 10 minutos.
  const { data: permitido, error: errorLimite } = await supabase.rpc("permitir_intento", {
    p_ip: `entrega:${prendaId}`,
    p_max: MAX_INTENTOS_ENTREGA,
    p_minutos: VENTANA_ENTREGA_MINUTOS,
  });
  if (errorLimite) {
    console.error("confirmarEntrega: permitir_intento falló:", errorLimite.message);
    return { error: "No pude revisar el código. Intenta otra vez." };
  }
  if (permitido === false) {
    return {
      error: "Demasiados intentos con esta prenda. Espera 10 minutos y vuelve a intentar.",
    };
  }

  // 4) Comparar.
  if (!mismoCodigo(codigo, normalizarCodigo(prenda.codigo_entrega))) {
    return { error: "El código no coincide." };
  }

  // 5) Guardar la entrega. Solo si sigue apartada y sin entregar (si dos
  //    pestañas confirman a la vez, solo una escribe la fecha).
  const { error: errorGuardar } = await supabase
    .from("prendas")
    .update({ entregada_en: new Date().toISOString() })
    .eq("id", prendaId)
    .eq("vendedor_id", vendedor.id)
    .eq("estado", "apartada")
    .is("entregada_en", null);
  if (errorGuardar) {
    console.error("confirmarEntrega: no pude guardar la entrega:", errorGuardar.message);
    return { error: "El código es correcto, pero no pude guardar la entrega. Intenta otra vez." };
  }

  // refresh() vuelve a dibujar el panel en la misma respuesta: la prenda
  // pasa a «Entregada» sin recargar la página.
  refresh();
  return { ok: true };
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

// Simula que el comprador pagó (anticipo o completo) una prenda que se está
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
    .select("estado, bloqueada_hasta, cobro_id, anticipo, monto_cobro")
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
    // Lo que se cobró (anticipo o precio), con respaldo en anticipo.
    p_monto: Number(prenda.monto_cobro ?? prenda.anticipo),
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
      tipo_pago: null,
      monto_cobro: null,
      codigo_entrega: null,
      entregada_en: null,
    })
    .eq("vendedor_id", vendedor.id);
  if (error) {
    console.error("reiniciarDemo falló:", error.message);
    redirect("/vender/panel?aviso=reinicio");
  }

  redirect("/vender/panel");
}

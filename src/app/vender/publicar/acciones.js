"use server";

import { redirect } from "next/navigation";
import { obtenerSupabase } from "../../../lib/supabase";
import { obtenerVendedor } from "../../../lib/sesion";
import { leerTienda } from "../../../lib/tiendas";
import { validarPrenda } from "../../../lib/validarPrenda";

const BUCKET = "fotos";
const MAX_FOTO_BYTES = 2 * 1024 * 1024; // 2 MB, igual que el bucket

// Un slug es una versión de un texto apta para una URL: minúsculas, sin
// acentos ni espacios. "Sudadera Negra Ñandú" -> "sudadera-negra-nandu".
function slug(texto) {
  const limpio = texto
    .normalize("NFD") // separa cada letra de su acento: "á" -> "a" + "´"
    .replace(/[̀-ͯ]/g, "") // y quita los acentos sueltos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // todo lo demás se vuelve guion
    .replace(/^-+|-+$/g, "") // sin guiones al principio ni al final
    .slice(0, 40)
    .replace(/-+$/g, "");
  return limpio || "prenda";
}

// 4 caracteres al azar (sin 0/o ni 1/l, que se confunden al leerlos).
function sufijo() {
  const letras = "abcdefghijkmnpqrstuvwxyz23456789";
  const azar = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(azar, (n) => letras[n % letras.length]).join("");
}

// ¿Es un JPEG de verdad? Todo JPEG empieza con los bytes FF D8 FF. No basta
// con el nombre o el tipo que dice el navegador: esos se pueden inventar.
function esJpeg(bytes) {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

// Publica una prenda. Recibe el estado anterior (useActionState) y el
// FormData: los datos del formulario empaquetados, campo por campo, con la
// foto incluida como archivo.
export async function publicarPrenda(_estadoAnterior, formData) {
  // 1) ¿Quién publica? Sale de la sesión verificada, nunca del formulario.
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }
  // Sin tienda no se publica (la página ya lo revisa; esto cubre a quien
  // llame la acción a mano).
  if (!(await leerTienda(vendedor.id))) {
    redirect("/vender/panel");
  }

  // 2) Validar todo otra vez aquí: el navegador ya lo revisó, pero alguien
  //    podría saltarse el formulario y mandar datos a mano.
  const textos = {
    nombre: formData.get("nombre"),
    talla: formData.get("talla"),
    precio: formData.get("precio"),
    anticipo: formData.get("anticipo"),
    modoPago: formData.get("modoPago"),
  };
  const { valores, errores } = validarPrenda(textos);

  const foto = formData.get("foto");
  let bytes = null;
  if (!(foto instanceof Blob) || foto.size === 0) {
    errores.foto = "Elige una foto de la prenda.";
  } else if (foto.size > MAX_FOTO_BYTES) {
    errores.foto = "La foto pesa más de 2 MB. Prueba con otra.";
  } else {
    bytes = new Uint8Array(await foto.arrayBuffer());
    if (!esJpeg(bytes)) {
      errores.foto = "La foto no es una imagen JPEG válida. Prueba con otra.";
    }
  }

  // Si algo está mal, regresamos los errores y lo que escribió la persona,
  // para que no tenga que llenar todo de nuevo.
  if (Object.keys(errores).length > 0) {
    return { errores, textos: limpiarTextos(textos) };
  }

  const supabase = obtenerSupabase();

  // 3) Subir la foto a {vendedor}/{uuid}.jpg. Un uuid es un id al azar tan
  //    largo que nunca se repite: así dos fotos jamás se pisan.
  const ruta = `${vendedor.id}/${crypto.randomUUID()}.jpg`;
  const { error: errorSubida } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, bytes, { contentType: "image/jpeg", upsert: false });
  if (errorSubida) {
    console.error("No se pudo subir la foto:", errorSubida.message);
    return {
      errores: { general: "No pude subir la foto. Intenta otra vez." },
      textos: limpiarTextos(textos),
    };
  }
  const urlFoto = supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;

  // 4) Guardar la prenda. Si el id al azar ya existiera (muy raro), se
  //    intenta con otro; 23505 es el código de Postgres para «ya existe».
  const base = slug(valores.nombre);
  let id = null;
  for (let intento = 0; intento < 3 && !id; intento++) {
    const candidato = `${base}-${sufijo()}`;
    const { error } = await supabase.from("prendas").insert({
      id: candidato,
      nombre: valores.nombre,
      talla: valores.talla,
      precio: valores.precio,
      anticipo: valores.anticipo,
      modo_pago: valores.modoPago,
      foto: urlFoto,
      estado: "disponible",
      vendedor_id: vendedor.id,
    });
    if (!error) {
      id = candidato;
    } else if (error.code !== "23505") {
      console.error("No se pudo guardar la prenda:", error.message);
      break;
    }
  }

  if (!id) {
    // No quedó guardada: borramos la foto para no dejar archivos huérfanos.
    await supabase.storage.from(BUCKET).remove([ruta]);
    return {
      errores: { general: "No pude publicar la prenda. Intenta otra vez." },
      textos: limpiarTextos(textos),
    };
  }

  // 5) Listo: al panel, que mostrará el aviso con la liga.
  redirect(`/vender/panel?nueva=${encodeURIComponent(id)}`);
}

function limpiarTextos(textos) {
  return Object.fromEntries(
    Object.entries(textos).map(([clave, valor]) => [clave, String(valor ?? "").slice(0, 100)])
  );
}

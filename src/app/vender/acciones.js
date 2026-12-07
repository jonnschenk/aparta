"use server";

// Server actions: funciones que corren en el servidor pero que un formulario
// del navegador puede llamar directamente (Next.js arma la petición por ti).

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteSesion } from "../../lib/sesion";

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// La dirección de este mismo sitio (http://localhost:3000 en local, o el
// dominio de Vercel), para que la liga del correo regrese al mismo lugar.
async function origenDelSitio() {
  const encabezados = await headers();
  const origen = encabezados.get("origin");
  if (origen) return origen;
  const host = encabezados.get("x-forwarded-host") ?? encabezados.get("host");
  const protocolo = encabezados.get("x-forwarded-proto") ?? "https";
  return `${protocolo}://${host}`;
}

// Manda la liga mágica al correo. Recibe el estado anterior del formulario
// (así funciona useActionState) y regresa el nuevo.
export async function enviarLiga(_estadoAnterior, formData) {
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  if (!CORREO_VALIDO.test(correo) || correo.length > 254) {
    return { estado: "error", mensaje: "Escribe un correo válido.", correo };
  }

  const supabase = await crearClienteSesion();
  const { error } = await supabase.auth.signInWithOtp({
    email: correo,
    options: { emailRedirectTo: `${await origenDelSitio()}/auth/confirm` },
  });

  if (error) {
    console.error("signInWithOtp falló:", error.status, error.code);
    const mensaje =
      error.status === 429
        ? "Pediste varias ligas seguidas. Espera un minuto y vuelve a intentar."
        : "No pude enviar la liga. Intenta otra vez en un momento.";
    return { estado: "error", mensaje, correo };
  }

  return { estado: "enviado", correo };
}

// Cierra la sesión (borra las cookies) y regresa a la entrada.
export async function salir() {
  const supabase = await crearClienteSesion();
  await supabase.auth.signOut();
  redirect("/vender");
}

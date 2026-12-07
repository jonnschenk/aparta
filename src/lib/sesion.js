import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

// Cliente de Supabase para la SESIÓN del vendedor (iniciar y cerrar sesión,
// saber quién es). Usa la clave publishable, no la secreta, y guarda la
// sesión en cookies del navegador. Solo se usa en el servidor.
//
// Se crea uno nuevo en cada petición (no se guarda en una variable global):
// cada petición trae las cookies de una persona distinta.
export async function crearClienteSesion() {
  const almacen = await cookies();

  return createServerClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return almacen.getAll();
        },
        setAll(cookiesNuevas) {
          try {
            cookiesNuevas.forEach(({ name, value, options }) =>
              almacen.set(name, value, options)
            );
          } catch {
            // Una página (Server Component) no puede escribir cookies. No
            // importa: el proxy (src/proxy.js) ya renovó la sesión antes.
          }
        },
      },
    }
  );
}

// ¿Quién es el vendedor de esta petición? getClaims() VERIFICA la firma del
// token de la cookie (no solo lo lee), así que nadie puede hacerse pasar por
// otro editando su cookie. Regresa { id, correo } o null si no hay sesión.
export async function obtenerVendedor() {
  const supabase = await crearClienteSesion();
  // getClaims() mira la hora (Date.now()) para saber si el token venció.
  // io() le avisa a Next que esto es por petición: al prerenderar se pausa
  // aquí; en una visita real sigue de inmediato.
  await io();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, correo: claims.email ?? "" };
}

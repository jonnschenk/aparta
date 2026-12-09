import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// El proxy corre ANTES de las páginas de /vender, /auth y /p. Hace dos cosas:
//   - En /p/{id}: revisa que la prenda exista (y no esté archivada). Si no,
//     responde la página de «no encontrada» con un 404 de verdad.
//   - En /vender y /auth: renueva la sesión de Supabase.
export async function proxy(request) {
  if (request.nextUrl.pathname.startsWith("/p/")) {
    return revisarPrenda(request);
  }
  return renovarSesion(request);
}

// ---------- /p/{id}: 404 si la prenda no existe ----------

// ¿Por qué aquí y no en la página? /p/[id] carga la prenda en streaming
// (Cache Components): para cuando la página sabe que no existe, la
// respuesta ya salió con código 200. El código solo se puede decidir ANTES
// de empezar, y eso es el proxy. La página sigue llamando a notFound() por
// si acaso (por ejemplo, si la prenda se archiva entre una cosa y otra).
async function revisarPrenda(request) {
  let id;
  try {
    id = decodeURIComponent(request.nextUrl.pathname.slice("/p/".length));
  } catch {
    return noEncontrada(request); // %-codificación inválida
  }
  if (!id || id.length > 100 || id.includes("/")) {
    return noEncontrada(request);
  }

  // Cliente propio, sin guardarlo en una variable global (la guía de Next
  // pide no depender de globales en el proxy). Usa la clave secreta porque
  // la tabla prendas no tiene políticas RLS; solo se pide el id.
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from("prendas")
      .select("id")
      .eq("id", id)
      .is("archivada_en", null)
      .maybeSingle();

    // Si la base falla, la página sigue su camino y muestra su propio
    // aviso de error: un 404 aquí mentiría («no existe» cuando no sabemos).
    if (error) {
      console.error("proxy: no pude revisar la prenda:", error.message);
      return NextResponse.next();
    }
    return data ? NextResponse.next() : noEncontrada(request);
  } catch (e) {
    console.error("proxy: no pude revisar la prenda:", e?.message);
    return NextResponse.next();
  }
}

// Reescribe a una dirección que no es ninguna página: Next responde con
// app/not-found.js y código 404. La barra de direcciones no cambia.
function noEncontrada(request) {
  return NextResponse.rewrite(new URL("/_no-encontrada", request.url));
}

// ---------- /vender y /auth: renovar la sesión ----------

// El token de acceso de Supabase dura poco, y si ya venció, aquí se cambia
// por uno nuevo y se guarda en las cookies. No redirige a nadie: cada
// página decide qué hacer si no hay sesión.
async function renovarSesion(request) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesNuevas, encabezados) {
          // Las cookies nuevas van a la petición (para que la página las vea
          // ya renovadas) y a la respuesta (para que el navegador las guarde).
          cookiesNuevas.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          respuesta = NextResponse.next({ request });
          cookiesNuevas.forEach(({ name, value, options }) =>
            respuesta.cookies.set(name, value, options)
          );
          // Encabezados que evitan que una caché guarde la sesión de alguien.
          Object.entries(encabezados ?? {}).forEach(([clave, valor]) =>
            respuesta.headers.set(clave, valor)
          );
        },
      },
    }
  );

  // No pongas código entre createServerClient y getClaims(): getClaims es lo
  // que dispara la renovación del token.
  await supabase.auth.getClaims();

  // Hay que regresar ESTA respuesta tal cual, con sus cookies.
  return respuesta;
}

// Solo /vender y /auth (y lo que cuelga de ellas) y la página de cada
// prenda (/p/{id}). No corre en /api.
export const config = {
  matcher: ["/vender/:path*", "/auth/:path*", "/p/:id"],
};

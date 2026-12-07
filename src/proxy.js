import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

// El proxy corre ANTES de cada página de /vender y /auth. Su único trabajo
// es renovar la sesión: el token de acceso de Supabase dura poco, y si ya
// venció, aquí se cambia por uno nuevo y se guarda en las cookies.
// No redirige a nadie: cada página decide qué hacer si no hay sesión.
export async function proxy(request) {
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

// Solo /vender y /auth (y lo que cuelga de ellas). No corre en /api ni en /p.
export const config = {
  matcher: ["/vender/:path*", "/auth/:path*"],
};

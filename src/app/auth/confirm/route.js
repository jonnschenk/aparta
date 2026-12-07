import { redirect } from "next/navigation";
import { crearClienteSesion } from "../../../lib/sesion";

// Aquí llega la persona al tocar la liga del correo. Supabase puede mandar
// la liga de dos formas, y aceptamos las dos:
//  - ?token_hash=...&type=email  → si cambiaste la plantilla del correo en
//    Supabase (recomendado: funciona aunque abras el correo en otro aparato).
//  - ?code=...                   → con la plantilla de siempre (flujo PKCE:
//    solo funciona en el mismo navegador donde pediste la liga).
// En los dos casos se crea la sesión (se guardan las cookies) y se entra al
// panel. Si algo falla, se regresa a /vender con un aviso.
export async function GET(request) {
  const parametros = new URL(request.url).searchParams;
  const tokenHash = parametros.get("token_hash");
  const tipo = parametros.get("type");
  const codigo = parametros.get("code");

  const supabase = await crearClienteSesion();
  let error = new Error("La liga no trae datos");

  if (tokenHash && tipo) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo }));
  } else if (codigo) {
    ({ error } = await supabase.auth.exchangeCodeForSession(codigo));
  }

  if (error) {
    console.error("No se pudo confirmar la liga:", error.message);
    // Solo un código fijo en la URL, nunca el texto del error.
    redirect("/vender?error=liga");
  }

  // Siempre al panel: no aceptamos un destino que venga en la URL, para que
  // nadie pueda usar esta ruta para mandar gente a otro sitio.
  redirect("/vender/panel");
}

// Genera una liga para entrar a /vender SIN mandar correo (el correo de
// Supabase solo permite unos pocos por hora). SOLO PARA PRUEBAS.
//
// ⚠️ Esta liga da acceso a CUALQUIER cuenta: basta con escribir su correo (y
// si la cuenta no existe, la crea). Por eso usa la clave secreta y solo debe
// correrse en tu computadora. Nunca la pongas en el frontend ni en una ruta.
//
// Uso:  node --env-file=.env.local scripts/liga-entrada.mjs micorreo@gmail.com
//       BASE_URL=https://aparta-xi.vercel.app node --env-file=.env.local scripts/liga-entrada.mjs micorreo@gmail.com
import { createClient } from "@supabase/supabase-js";

const correo = process.argv[2];
const url = process.env.SUPABASE_URL;
const clave = process.env.SUPABASE_SECRET_KEY;
const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

if (!correo) {
  console.error("Falta el correo. Uso: node --env-file=.env.local scripts/liga-entrada.mjs micorreo@gmail.com");
  process.exit(1);
}
if (!url || !clave) {
  console.error("Faltan SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(url, clave, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// generateLink crea la liga que iría en el correo, pero no lo envía. De ella
// solo usamos hashed_token, el mismo dato que trae la plantilla de correo.
const { data, error } = await supabase.auth.admin.generateLink({
  type: "magiclink",
  email: correo,
});

if (error || !data?.properties?.hashed_token) {
  console.error("No pude generar la liga:", error?.message ?? "sin token");
  process.exit(1);
}

// verifyOtp acepta type=email para una liga de entrada por correo («magiclink»
// es el nombre viejo y está marcado como obsoleto). /auth/confirm ya lo maneja.
const liga = `${base}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=email`;
console.log("Abre esta liga en tu navegador (sirve una sola vez, dura 1 hora):\n");
console.log(liga);

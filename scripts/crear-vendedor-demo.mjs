// Crea la cuenta de demostración (correo + contraseña) SIN mandar correo.
// La cuenta queda ya confirmada (email_confirm: true), así que puede entrar
// con el botón «Entrar a la cuenta de demostración» de /vender.
//
// Usa la clave secreta: córrelo solo en tu computadora.
//
// Uso:  node --env-file=.env.local scripts/crear-vendedor-demo.mjs
//       node --env-file=.env.local scripts/crear-vendedor-demo.mjs --cambiar-clave
//       (si la cuenta ya existe, le pone la contraseña de DEMO_VENDEDOR_CLAVE)
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const clave = process.env.SUPABASE_SECRET_KEY;
const correo = (process.env.DEMO_VENDEDOR_CORREO ?? "").trim().toLowerCase();
const contrasena = process.env.DEMO_VENDEDOR_CLAVE ?? "";

if (!url || !clave) {
  console.error("Faltan SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local");
  process.exit(1);
}
if (!correo || !contrasena) {
  console.error("Faltan DEMO_VENDEDOR_CORREO o DEMO_VENDEDOR_CLAVE en .env.local");
  process.exit(1);
}
if (contrasena.length < 20) {
  console.warn("Aviso: la contraseña es corta. Usa algo como: openssl rand -base64 24");
}

const supabase = createClient(url, clave, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await supabase.auth.admin.createUser({
  email: correo,
  password: contrasena,
  email_confirm: true,
});

if (!error) {
  console.log("Cuenta demo creada:", correo);
  console.log("Id del usuario:", data.user.id);
  console.log("Ponlo en DEMO_VENDEDOR_ID (en .env.local y en Vercel).");
  process.exit(0);
}

// ¿Ya existía? No es un error: buscamos su id para mostrarlo. Con
// --cambiar-clave, además le ponemos la contraseña de DEMO_VENDEDOR_CLAVE
// (sirve si la cuenta se creó antes con otra contraseña).
const cambiarClave = process.argv.includes("--cambiar-clave");

if (error.code === "email_exists" || error.code === "user_already_exists") {
  console.log(`La cuenta ${correo} ya existe.`);
  for (let pagina = 1; pagina <= 50; pagina++) {
    const { data: lista, error: errorLista } = await supabase.auth.admin.listUsers({
      page: pagina,
      perPage: 1000,
    });
    if (errorLista) {
      console.error("No pude buscar su id:", errorLista.message);
      process.exit(0);
    }
    const usuario = lista.users.find((u) => u.email?.toLowerCase() === correo);
    if (usuario) {
      console.log("Id del usuario:", usuario.id);
      console.log("Ponlo en DEMO_VENDEDOR_ID (en .env.local y en Vercel).");
      if (!cambiarClave) {
        console.log("No cambié su contraseña. Para ponerle la de .env.local, agrega --cambiar-clave");
        process.exit(0);
      }
      const { error: errorClave } = await supabase.auth.admin.updateUserById(usuario.id, {
        password: contrasena,
        email_confirm: true,
      });
      if (errorClave) {
        console.error("No pude cambiar la contraseña:", errorClave.message);
        process.exit(1);
      }
      console.log("Listo: la cuenta demo ahora usa la contraseña de DEMO_VENDEDOR_CLAVE.");
      process.exit(0);
    }
    if (lista.users.length < 1000) break;
  }
  console.log("No encontré su id en la lista de usuarios.");
  process.exit(0);
}

console.error("No pude crear la cuenta demo:", error.code ?? "", error.message);
process.exit(1);

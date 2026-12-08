// La cuenta de demostración (para los jueces). Su correo y su contraseña
// viven en variables del servidor; este archivo nunca se importa desde un
// componente "use client", así que la contraseña no llega al navegador.

function correoDemo() {
  return (process.env.DEMO_VENDEDOR_CORREO ?? "").trim().toLowerCase();
}

// ¿Está configurada la cuenta demo en este servidor?
export function hayCuentaDemo() {
  return Boolean(correoDemo() && process.env.DEMO_VENDEDOR_CLAVE);
}

// ¿El vendedor de ESTA sesión es la cuenta demo? Recibe lo que regresa
// obtenerVendedor() (un correo verificado por Supabase, no algo que mandó
// el navegador). Sin cuenta demo configurada, siempre es false.
export function esVendedorDemo(vendedor) {
  const demo = correoDemo();
  if (!demo || !vendedor?.correo) return false;
  return vendedor.correo.trim().toLowerCase() === demo;
}

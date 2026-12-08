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

// ¿Esta prenda es de la cuenta demo? Compara el vendedor_id de la prenda
// (leído de la base) con DEMO_VENDEDOR_ID. Se decide por QUIÉN vende, no por
// el nombre de la tienda, así nadie más puede ponerse el logo de dos puntos
// llamando «dos puntos» a su tienda. Sin DEMO_VENDEDOR_ID, siempre es false.
export function esPrendaDeDemo(vendedorId) {
  const idDemo = (process.env.DEMO_VENDEDOR_ID ?? "").trim().toLowerCase();
  if (!idDemo || !vendedorId) return false;
  return String(vendedorId).toLowerCase() === idDemo;
}

// ¿El vendedor de ESTA sesión es la cuenta demo? Recibe lo que regresa
// obtenerVendedor() (un correo verificado por Supabase, no algo que mandó
// el navegador). Sin cuenta demo configurada, siempre es false.
export function esVendedorDemo(vendedor) {
  const demo = correoDemo();
  if (!demo || !vendedor?.correo) return false;
  return vendedor.correo.trim().toLowerCase() === demo;
}

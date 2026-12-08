// Reglas de la tienda. Las usan el formulario (para limitar lo que se
// escribe) y el server action (que es el que de verdad decide). Son las
// mismas que revisa la base en supabase/tiendas.sql.

export const MAX_NOMBRE_TIENDA = 40;
export const MAX_INSTAGRAM = 30;

// Lo que Instagram acepta en un usuario: letras, números, punto y guion bajo.
const USUARIO_INSTAGRAM = /^[A-Za-z0-9._]{1,30}$/;

// Recibe los textos del formulario y regresa { valores, errores }.
export function validarTienda({ nombre, instagram }) {
  const errores = {};
  const valores = {
    nombre: String(nombre ?? "").trim().replace(/\s+/g, " "),
    // Si alguien escribe «@mitienda», le quitamos la @ en lugar de regañarlo.
    instagram: String(instagram ?? "").trim().replace(/^@+/, "").toLowerCase(),
  };

  if (!valores.nombre) {
    errores.nombre = "Escribe el nombre de tu tienda.";
  } else if (valores.nombre.length > MAX_NOMBRE_TIENDA) {
    errores.nombre = `Máximo ${MAX_NOMBRE_TIENDA} caracteres.`;
  }

  if (!valores.instagram) {
    valores.instagram = null; // opcional: vacío se guarda como null
  } else if (valores.instagram.length > MAX_INSTAGRAM) {
    errores.instagram = `Máximo ${MAX_INSTAGRAM} caracteres.`;
  } else if (!USUARIO_INSTAGRAM.test(valores.instagram)) {
    errores.instagram = "Solo letras, números, punto y guion bajo, sin @.";
  }

  return { valores, errores };
}

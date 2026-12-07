// Reglas de una prenda nueva. Las usan el formulario (para avisar rápido,
// en el navegador) y el server action (que es el que de verdad decide: lo
// que llega del navegador se puede falsificar). Por eso viven en un solo
// lugar: así las dos validaciones nunca se contradicen.

export const MAX_NOMBRE = 60;
export const MAX_TALLA = 10;
export const MAX_PRECIO = 100000;

// Un monto en pesos: solo dígitos, con punto y hasta dos decimales.
const MONTO = /^\d{1,6}(\.\d{1,2})?$/;

function leerMonto(texto) {
  const limpio = String(texto ?? "").trim().replace(/,/g, "");
  if (!MONTO.test(limpio)) return null;
  return Number(limpio);
}

// Recibe los textos del formulario y regresa { valores, errores }.
// errores es un objeto { campo: "mensaje" }; vacío si todo está bien.
export function validarPrenda({ nombre, talla, precio, anticipo }) {
  const errores = {};
  const valores = {
    nombre: String(nombre ?? "").trim().replace(/\s+/g, " "),
    talla: String(talla ?? "").trim(),
    precio: leerMonto(precio),
    anticipo: leerMonto(anticipo),
  };

  if (!valores.nombre) {
    errores.nombre = "Escribe el nombre de la prenda.";
  } else if (valores.nombre.length > MAX_NOMBRE) {
    errores.nombre = `Máximo ${MAX_NOMBRE} caracteres.`;
  }

  if (!valores.talla) {
    errores.talla = "Escribe la talla.";
  } else if (valores.talla.length > MAX_TALLA) {
    errores.talla = `Máximo ${MAX_TALLA} caracteres.`;
  }

  if (valores.precio === null) {
    errores.precio = "Escribe el precio en pesos, con dos decimales como máximo.";
  } else if (valores.precio <= 0) {
    errores.precio = "El precio debe ser mayor a $0.";
  } else if (valores.precio > MAX_PRECIO) {
    errores.precio = "El precio máximo es $100,000.";
  }

  if (valores.anticipo === null) {
    errores.anticipo = "Escribe el anticipo en pesos, con dos decimales como máximo.";
  } else if (valores.anticipo < 0.01) {
    errores.anticipo = "El anticipo mínimo es $0.01.";
  } else if (valores.precio !== null && valores.anticipo > valores.precio) {
    errores.anticipo = "El anticipo no puede ser mayor que el precio.";
  }

  return { valores, errores };
}

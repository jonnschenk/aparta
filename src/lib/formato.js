// Muestra un monto en pesos: 400 -> "$400", 0.01 -> "$0.01".
export function pesos(monto) {
  const numero = Number(monto);
  const decimales = Number.isInteger(numero) ? 0 : 2;
  return numero.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

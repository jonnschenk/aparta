// Muestra un monto en pesos, siempre con centavos: 400 -> "$400.00",
// 0.01 -> "$0.01", 1500 -> "$1,500.00".
export function pesos(monto) {
  return Number(monto).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

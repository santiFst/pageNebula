/**
 * Formatea un número entero a moneda colombiana (COP)
 * Ejemplo: 4250000 -> "$ 4.250.000"
 */
export function formatearMoneda(valor) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(valor);
}
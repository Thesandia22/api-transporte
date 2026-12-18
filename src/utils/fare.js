// Cálculo da tarifa (BRL).
// Regra simples e transparente, fácil de ajustar depois:
//   tarifa = max(tarifa mínima, base + preço por km * distância)
// Valores em reais (R$).
export const BASE_FARE = 5.0;
export const PRICE_PER_KM = 2.5;
export const MIN_FARE = 8.0;

/**
 * Calcula a tarifa de uma viagem a partir da distância em km.
 * @param {number} distanceKm - distância em quilômetros (> 0)
 * @returns {number} tarifa em reais, com 2 casas decimais
 */
export function calculateFare(distanceKm) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    throw new Error('distanceKm deve ser um número maior que zero');
  }
  const fare = BASE_FARE + PRICE_PER_KM * distanceKm;
  return Math.max(MIN_FARE, Number(fare.toFixed(2)));
}

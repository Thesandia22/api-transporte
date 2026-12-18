import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateFare, BASE_FARE, PRICE_PER_KM, MIN_FARE } from '../src/utils/fare.js';

describe('calculateFare', () => {
  it('cobra base + preço por km', () => {
    // 5 + 2.5 * 10 = 30
    assert.equal(calculateFare(10), BASE_FARE + PRICE_PER_KM * 10);
  });

  it('respeita a tarifa mínima', () => {
    // 5 + 2.5 * 0.5 = 6.25 -> mínimo de R$ 8
    assert.equal(calculateFare(0.5), MIN_FARE);
  });

  it('rejeita distância inválida', () => {
    assert.throws(() => calculateFare(0), /maior que zero/);
    assert.throws(() => calculateFare(-3), /maior que zero/);
  });
});

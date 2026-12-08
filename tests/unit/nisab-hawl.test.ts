import { describe, expect, it } from 'vitest';
import {
  computeNisabThreshold,
  evaluateHawl,
  meetsNisab,
  type MetalPrice,
} from '../../src/index.js';
import { toDecimal, toPlain } from '../../src/utils/decimal.js';
import { GOLD_LKR } from '../fixtures/inputs.js';

const SILVER_LKR: MetalPrice = { ...GOLD_LKR, metal: 'silver', pricePerGram: '50' };
const ctx = {
  baseCurrency: 'LKR',
  exchangeRates: [],
  referenceTime: new Date('2026-03-01T12:00:00Z'),
  maxAgeHours: 24,
};

describe('computeNisabThreshold', () => {
  it('multiplies configured grams by the metal price', () => {
    const r = computeNisabThreshold(
      { basis: 'gold', goldGrams: '100', comparison: 'gte' },
      [GOLD_LKR],
      ctx,
    );
    expect(r.ok && toPlain(r.threshold)).toBe('500000');
  });

  it('takes the lower value when the basis is lower_of_gold_and_silver', () => {
    const r = computeNisabThreshold(
      {
        basis: 'lower_of_gold_and_silver',
        goldGrams: '100',
        silverGrams: '1000',
        comparison: 'gte',
      },
      [GOLD_LKR, SILVER_LKR],
      ctx,
    );
    expect(r.ok && toPlain(r.threshold)).toBe('50000');
    expect(r.ok && r.pricesUsed).toHaveLength(2);
  });

  it('reports a missing metal price', () => {
    const r = computeNisabThreshold(
      { basis: 'silver', silverGrams: '10', comparison: 'gte' },
      [GOLD_LKR],
      ctx,
    );
    expect(!r.ok && r.issues[0]?.code).toBe('METAL_PRICE_MISSING');
  });
});

describe('meetsNisab', () => {
  const t = toDecimal('100');
  it('gte includes the boundary', () => {
    expect(meetsNisab(toDecimal('100'), t, 'gte')).toBe(true);
  });
  it('gt excludes the boundary', () => {
    expect(meetsNisab(toDecimal('100'), t, 'gt')).toBe(false);
  });
});

describe('evaluateHawl', () => {
  it('blocks when the rule is unresolved', () => {
    const r = evaluateHawl({ mode: 'unresolved', note: 'pending' }, { userAttestsComplete: true });
    expect(r.state === 'blocked' && r.issue.code).toBe('HAWL_UNRESOLVED');
  });
  it('blocks when the user has not declared', () => {
    const r = evaluateHawl({ mode: 'user_attestation' }, undefined);
    expect(r.state === 'blocked' && r.issue.code).toBe('HAWL_NOT_DECLARED');
  });
  it('records the attestation', () => {
    expect(evaluateHawl({ mode: 'user_attestation' }, { userAttestsComplete: false }).state).toBe(
      'not_complete',
    );
  });
});

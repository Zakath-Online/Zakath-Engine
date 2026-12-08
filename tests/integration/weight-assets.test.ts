import { describe, expect, it } from 'vitest';
import { calculateZakat, type CalculationInput, type MetalPrice } from '../../src/index.js';
import { GOLD_LKR, USD_LKR, sampleInput } from '../fixtures/inputs.js';
import { TEST_METHODOLOGY } from '../fixtures/test-methodology.js';

const codes = (r: { issues: { code: string }[] }) => r.issues.map((i) => i.code);

const GOLD_USD: MetalPrice = { ...GOLD_LKR, pricePerGram: '20', currency: 'USD' };

function weightInput(overrides: Partial<CalculationInput> = {}): CalculationInput {
  return sampleInput({
    assets: [
      { id: 'cash-1', category: 'cash_and_savings', value: { amount: '500000', currency: 'LKR' } },
      { id: 'ring', category: 'gold', label: 'Ring', weight: { metal: 'gold', grams: '20' } },
    ],
    liabilities: [],
    ...overrides,
  });
}

describe('weight-based assets', () => {
  it('values a gold weight from the supplied price', () => {
    const r = calculateZakat(weightInput(), TEST_METHODOLOGY);
    const ring = r.breakdown.find((l) => l.refId === 'ring');
    expect(r.status).toBe('computed');
    expect(ring?.weight).toEqual({ metal: 'gold', grams: '20' });
    expect(ring?.original).toEqual({ amount: '100000', currency: 'LKR' });
    expect(ring?.converted).toBe('100000');
    expect(ring?.metalValuation).toMatchObject({ pricePerGram: '5000', currency: 'LKR' });
    expect(r.totals.grossAssets).toBe('600000.00');
  });

  it('converts a foreign-currency metal price and records the rate used', () => {
    const r = calculateZakat(
      weightInput({ metalPrices: [GOLD_USD], exchangeRates: [USD_LKR] }),
      TEST_METHODOLOGY,
    );
    const ring = r.breakdown.find((l) => l.refId === 'ring');
    expect(ring?.original).toEqual({ amount: '400', currency: 'USD' });
    expect(ring?.converted).toBe('120000');
    expect(r.valuationsUsed.exchangeRates).toContain(USD_LKR);
  });

  it('lists a metal price used by both nisab and an asset once', () => {
    const r = calculateZakat(weightInput(), TEST_METHODOLOGY);
    expect(r.valuationsUsed.metalPrices).toEqual([GOLD_LKR]);
  });

  it('blocks when no price exists for the metal', () => {
    const r = calculateZakat(
      weightInput({
        assets: [{ id: 'bar', category: 'silver', weight: { metal: 'silver', grams: '100' } }],
      }),
      TEST_METHODOLOGY,
    );
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('METAL_PRICE_MISSING');
  });

  it('blocks when the metal price is stale', () => {
    const stale = { ...GOLD_LKR, asOf: '2026-02-01T10:00:00Z' };
    const r = calculateZakat(weightInput({ metalPrices: [stale] }), TEST_METHODOLOGY);
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('VALUATION_STALE');
  });
});

describe('weight-based asset validation', () => {
  const run = (asset: unknown) =>
    calculateZakat(
      sampleInput({ assets: [asset as CalculationInput['assets'][number]] }),
      TEST_METHODOLOGY,
    );

  it('rejects an asset with both value and weight', () => {
    const r = run({
      id: 'x',
      category: 'gold',
      value: { amount: '1', currency: 'LKR' },
      weight: { metal: 'gold', grams: '1' },
    });
    expect(r.issues[0]?.message).toMatch(/exactly one of value, weight or holding/);
  });

  it('rejects an asset with neither value nor weight', () => {
    expect(run({ id: 'x', category: 'gold' }).status).toBe('blocked');
  });

  it('rejects a weight whose metal does not match the category', () => {
    const r = run({ id: 'x', category: 'silver', weight: { metal: 'gold', grams: '1' } });
    expect(r.issues[0]?.path).toBe('assets.0.weight.metal');
  });

  it('rejects a weight outside the metal categories', () => {
    const r = run({ id: 'x', category: 'cash_and_savings', weight: { metal: 'gold', grams: '1' } });
    expect(r.status).toBe('blocked');
  });

  it('rejects an unknown metal', () => {
    const r = run({ id: 'x', category: 'gold', weight: { metal: 'platinum', grams: '1' } });
    expect(r.issues[0]?.message).toMatch(/gold or silver/);
  });

  it('rejects negative or malformed grams', () => {
    expect(
      run({ id: 'x', category: 'gold', weight: { metal: 'gold', grams: '-1' } }).issues[0]?.path,
    ).toBe('assets.0.weight.grams');
    expect(
      run({ id: 'x', category: 'gold', weight: { metal: 'gold', grams: '1e3' } }).issues[0]?.path,
    ).toBe('assets.0.weight.grams');
  });
});

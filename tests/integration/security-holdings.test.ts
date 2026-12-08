import { describe, expect, it } from 'vitest';
import { calculateZakat, type CalculationInput, type SecurityPrice } from '../../src/index.js';
import { USD_LKR, sampleInput } from '../fixtures/inputs.js';
import { TEST_METHODOLOGY } from '../fixtures/test-methodology.js';

const codes = (r: { issues: { code: string }[] }) => r.issues.map((i) => i.code);

// Synthetic instrument and price, invented for testing.
const FUND_LKR: SecurityPrice = {
  instrument: 'TEST:FUND',
  price: '250.5',
  currency: 'LKR',
  asOf: '2026-03-01T10:00:00Z',
  source: { provider: 'test-fixture', retrievedAt: '2026-03-01T10:00:00Z' },
};
const FUND_USD: SecurityPrice = { ...FUND_LKR, price: '2', currency: 'USD' };

function holdingInput(overrides: Partial<CalculationInput> = {}): CalculationInput {
  return sampleInput({
    assets: [
      { id: 'cash-1', category: 'cash_and_savings', value: { amount: '500000', currency: 'LKR' } },
      {
        id: 'fund',
        category: 'shares_and_investments',
        holding: { instrument: 'TEST:FUND', quantity: '10' },
      },
    ],
    liabilities: [],
    securityPrices: [FUND_LKR],
    ...overrides,
  });
}

describe('quantity-based security holdings', () => {
  it('values a holding at the supplied unit price', () => {
    const r = calculateZakat(holdingInput(), TEST_METHODOLOGY);
    const fund = r.breakdown.find((l) => l.refId === 'fund');
    expect(r.status).toBe('computed');
    expect(fund?.holding).toEqual({ instrument: 'TEST:FUND', quantity: '10' });
    expect(fund?.original).toEqual({ amount: '2505', currency: 'LKR' });
    expect(fund?.converted).toBe('2505');
    expect(fund?.securityValuation).toMatchObject({
      price: '250.5',
      currency: 'LKR',
      provider: 'test-fixture',
    });
    expect(r.valuationsUsed.securityPrices).toEqual([FUND_LKR]);
  });

  it('allows fractional units', () => {
    const r = calculateZakat(
      holdingInput({
        assets: [
          {
            id: 'fund',
            category: 'shares_and_investments',
            holding: { instrument: 'TEST:FUND', quantity: '0.4' },
          },
        ],
      }),
      TEST_METHODOLOGY,
    );
    expect(r.breakdown[0]?.converted).toBe('100.2');
  });

  it('converts a foreign-currency price and records the rate used', () => {
    const r = calculateZakat(
      holdingInput({ securityPrices: [FUND_USD], exchangeRates: [USD_LKR] }),
      TEST_METHODOLOGY,
    );
    const fund = r.breakdown.find((l) => l.refId === 'fund');
    expect(fund?.original).toEqual({ amount: '20', currency: 'USD' });
    expect(fund?.converted).toBe('6000');
    expect(r.valuationsUsed.exchangeRates).toContain(USD_LKR);
  });

  it('records no security prices when no holding is given', () => {
    const r = calculateZakat(sampleInput({ securityPrices: [FUND_LKR] }), TEST_METHODOLOGY);
    expect(r.valuationsUsed.securityPrices).toEqual([]);
  });

  it('blocks when no price exists for the instrument', () => {
    const r = calculateZakat(holdingInput({ securityPrices: [] }), TEST_METHODOLOGY);
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('SECURITY_PRICE_MISSING');
  });

  it('matches instruments exactly', () => {
    const other = { ...FUND_LKR, instrument: 'test:fund' };
    const r = calculateZakat(holdingInput({ securityPrices: [other] }), TEST_METHODOLOGY);
    expect(codes(r)).toContain('SECURITY_PRICE_MISSING');
  });

  it('blocks when the price is stale', () => {
    const stale = { ...FUND_LKR, asOf: '2026-02-01T10:00:00Z' };
    const r = calculateZakat(holdingInput({ securityPrices: [stale] }), TEST_METHODOLOGY);
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('VALUATION_STALE');
  });

  it('blocks when a foreign-currency price has no exchange rate', () => {
    const r = calculateZakat(
      holdingInput({ securityPrices: [FUND_USD], exchangeRates: [] }),
      TEST_METHODOLOGY,
    );
    expect(codes(r)).toContain('EXCHANGE_RATE_MISSING');
  });
});

describe('security holding validation', () => {
  const run = (asset: unknown, extra: Partial<CalculationInput> = {}) =>
    calculateZakat(
      sampleInput({ assets: [asset as CalculationInput['assets'][number]], ...extra }),
      TEST_METHODOLOGY,
    );
  const paths = (r: { issues: { path?: string }[] }) => r.issues.map((i) => i.path);

  it('rejects a holding outside shares and investments', () => {
    const r = run({
      id: 'x',
      category: 'cash_and_savings',
      holding: { instrument: 'A', quantity: '1' },
    });
    expect(paths(r)).toContain('assets.0.holding');
  });

  it('rejects a holding combined with a value', () => {
    const r = run({
      id: 'x',
      category: 'shares_and_investments',
      holding: { instrument: 'A', quantity: '1' },
      value: { amount: '1', currency: 'LKR' },
    });
    expect(r.issues[0]?.message).toMatch(/exactly one of value, weight or holding/);
  });

  it('rejects an empty instrument', () => {
    const r = run({
      id: 'x',
      category: 'shares_and_investments',
      holding: { instrument: ' ', quantity: '1' },
    });
    expect(paths(r)).toContain('assets.0.holding.instrument');
  });

  it.each(['-1', '1e3', 'ten'])('rejects quantity %s', (quantity) => {
    const r = run({
      id: 'x',
      category: 'shares_and_investments',
      holding: { instrument: 'A', quantity },
    });
    expect(paths(r)).toContain('assets.0.holding.quantity');
  });

  it('rejects a non-positive security price', () => {
    const r = run(
      { id: 'x', category: 'cash_and_savings', value: { amount: '1', currency: 'LKR' } },
      { securityPrices: [{ ...FUND_LKR, price: '0' }] },
    );
    expect(paths(r)).toContain('securityPrices.0.price');
  });

  it('rejects a security price without a timezone', () => {
    const r = run(
      { id: 'x', category: 'cash_and_savings', value: { amount: '1', currency: 'LKR' } },
      { securityPrices: [{ ...FUND_LKR, asOf: '2026-03-01T10:00:00' }] },
    );
    expect(paths(r)).toContain('securityPrices.0.asOf');
  });
});

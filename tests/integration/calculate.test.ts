import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, calculateZakat, summariseBreakdown } from '../../src/index.js';
import { GOLD_LKR, sampleInput } from '../fixtures/inputs.js';
import { TEST_METHODOLOGY, withMethodology } from '../fixtures/test-methodology.js';

const codes = (r: { issues: { code: string }[] }) => r.issues.map((i) => i.code);

describe('calculateZakat', () => {
  it('computes a full result from an explicit methodology', () => {
    const r = calculateZakat(sampleInput(), TEST_METHODOLOGY);
    expect(r.status).toBe('computed');
    expect(r.totals).toEqual({
      grossAssets: '900000.00',
      includedAssets: '850000.00',
      deductions: '50000.00',
      netZakatable: '800000.00',
      nisabThreshold: '500000.00',
      zakatDue: '80000.00',
    });
    expect(r.rounding).toEqual({ mode: 'half_up', scale: 2 });
    expect(r.engineVersion).toBe(ENGINE_VERSION);
    expect(r.valuationsUsed.exchangeRates).toHaveLength(1);
    expect(r.valuationsUsed.metalPrices).toHaveLength(1);
  });

  it('is never authoritative for a methodology that is not approved', () => {
    const r = calculateZakat(sampleInput(), TEST_METHODOLOGY);
    expect(r.authoritative).toBe(false);
    expect(codes(r)).toContain('METHODOLOGY_NOT_APPROVED');
  });

  it('is deterministic', () => {
    expect(calculateZakat(sampleInput(), TEST_METHODOLOGY)).toEqual(
      calculateZakat(sampleInput(), TEST_METHODOLOGY),
    );
  });

  it('blocks without a methodology but still reports converted values', () => {
    const r = calculateZakat(sampleInput(), null);
    expect(r.status).toBe('blocked');
    expect(codes(r)).toEqual(['METHODOLOGY_NOT_SELECTED']);
    expect(r.totals).toEqual({ grossAssets: '900000.00' });
    expect(r.breakdown.every((l) => l.treatment === undefined)).toBe(true);
  });

  it('blocks when an entry uses an unresolved category', () => {
    const input = sampleInput();
    input.assets.push({
      id: 'c-1',
      category: 'cryptocurrency',
      value: { amount: '1', currency: 'LKR' },
    });
    const r = calculateZakat(input, TEST_METHODOLOGY);
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('CATEGORY_TREATMENT_UNRESOLVED');
    expect(r.totals.zakatDue).toBeUndefined();
  });

  it('does not block on unresolved categories that are not used', () => {
    expect(calculateZakat(sampleInput(), TEST_METHODOLOGY).status).toBe('computed');
  });

  it('reports below_nisab with zero due', () => {
    const r = calculateZakat(
      sampleInput(),
      withMethodology({ nisab: { basis: 'gold', goldGrams: '1000', comparison: 'gte' } }),
    );
    expect(r.status).toBe('below_nisab');
    expect(r.totals.zakatDue).toBe('0.00');
  });

  it('reports hawl_not_complete without a due amount', () => {
    const r = calculateZakat(
      sampleInput({ hawl: { userAttestsComplete: false } }),
      TEST_METHODOLOGY,
    );
    expect(r.status).toBe('hawl_not_complete');
    expect(r.totals.zakatDue).toBeUndefined();
  });

  it('blocks deprecated methodologies', () => {
    const r = calculateZakat(sampleInput(), withMethodology({ status: 'deprecated' }));
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('METHODOLOGY_DEPRECATED');
  });

  it('blocks on stale valuations', () => {
    const r = calculateZakat(sampleInput(), TEST_METHODOLOGY, {
      valuationReferenceTime: '2026-03-10T12:00:00Z',
    });
    expect(r.status).toBe('blocked');
    expect(codes(r)).toContain('VALUATION_STALE');
  });

  it('returns every input problem at once', () => {
    const r = calculateZakat(
      sampleInput({
        assessmentDate: '2026-02-30',
        assets: [
          { id: 'x', category: 'cash_and_savings', value: { amount: '-1', currency: 'usd' } },
        ],
      }),
      TEST_METHODOLOGY,
    );
    expect(r.status).toBe('blocked');
    expect(r.issues.map((i) => i.path)).toEqual([
      'assessmentDate',
      'assets.0.value.amount',
      'assets.0.value.currency',
    ]);
  });

  it('applies the configured rounding mode only to reported totals', () => {
    const input = sampleInput({
      assets: [
        { id: 'c', category: 'cash_and_savings', value: { amount: '1000.05', currency: 'LKR' } },
      ],
      liabilities: [],
      metalPrices: [{ ...GOLD_LKR, pricePerGram: '1' }],
    });
    expect(calculateZakat(input, TEST_METHODOLOGY).totals.zakatDue).toBe('100.01');
    expect(
      calculateZakat(input, TEST_METHODOLOGY, { rounding: { mode: 'half_even' } }).totals.zakatDue,
    ).toBe('100.00');
  });

  it('requires minor units for unknown currencies', () => {
    const r = calculateZakat(
      sampleInput({ baseCurrency: 'XTS', assets: [], liabilities: [], metalPrices: [] }),
      TEST_METHODOLOGY,
    );
    expect(codes(r)).toContain('CURRENCY_MINOR_UNITS_UNKNOWN');
  });
});

describe('summariseBreakdown', () => {
  it('groups lines by kind and category', () => {
    const summary = summariseBreakdown(calculateZakat(sampleInput(), TEST_METHODOLOGY).breakdown);
    expect(summary.find((s) => s.category === 'receivables')).toEqual({
      kind: 'asset',
      category: 'receivables',
      entries: 1,
      converted: '100000',
      contribution: '50000',
    });
  });
});

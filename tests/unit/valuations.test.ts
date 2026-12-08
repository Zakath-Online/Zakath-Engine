import { describe, expect, it } from 'vitest';
import { convertToBase, type ExchangeRate } from '../../src/index.js';
import { toPlain } from '../../src/utils/decimal.js';
import { USD_LKR } from '../fixtures/inputs.js';

const ctx = (rates: ExchangeRate[], maxAgeHours = 24) => ({
  baseCurrency: 'LKR',
  exchangeRates: rates,
  referenceTime: new Date('2026-03-01T12:00:00Z'),
  maxAgeHours,
});

describe('convertToBase', () => {
  it('passes base-currency amounts through unchanged', () => {
    const r = convertToBase({ amount: '10.50', currency: 'LKR' }, ctx([]), 'p');
    expect(r.ok && toPlain(r.value)).toBe('10.5');
  });

  it('uses a direct rate', () => {
    const r = convertToBase({ amount: '2', currency: 'USD' }, ctx([USD_LKR]), 'p');
    expect(r.ok && toPlain(r.value)).toBe('600');
    expect(r.ok && r.detail?.inverted).toBe(false);
  });

  it('uses an inverse rate', () => {
    const inverse: ExchangeRate = { ...USD_LKR, base: 'LKR', quote: 'USD', rate: '0.004' };
    const r = convertToBase({ amount: '2', currency: 'USD' }, ctx([inverse]), 'p');
    expect(r.ok && toPlain(r.value)).toBe('500');
    expect(r.ok && r.detail?.inverted).toBe(true);
  });

  it('reports a missing rate', () => {
    const r = convertToBase({ amount: '1', currency: 'EUR' }, ctx([USD_LKR]), 'p');
    expect(!r.ok && r.issue.code).toBe('EXCHANGE_RATE_MISSING');
  });

  it('rejects stale rates', () => {
    const old = { ...USD_LKR, asOf: '2026-02-20T00:00:00Z' };
    const r = convertToBase({ amount: '1', currency: 'USD' }, ctx([old]), 'p');
    expect(!r.ok && r.issue.code).toBe('VALUATION_STALE');
  });

  it('selects the rate closest to the reference time', () => {
    const older = { ...USD_LKR, rate: '290', asOf: '2026-03-01T00:00:00Z' };
    const r = convertToBase({ amount: '1', currency: 'USD' }, ctx([older, USD_LKR]), 'p');
    expect(r.ok && toPlain(r.value)).toBe('300');
  });
});

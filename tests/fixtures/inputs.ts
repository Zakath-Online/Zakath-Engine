import type { CalculationInput, ExchangeRate, MetalPrice } from '../../src/index.js';

const source = { provider: 'test-fixture', retrievedAt: '2026-03-01T10:00:00Z' };

export const USD_LKR: ExchangeRate = {
  base: 'USD',
  quote: 'LKR',
  rate: '300',
  asOf: '2026-03-01T10:00:00Z',
  source,
};

export const GOLD_LKR: MetalPrice = {
  metal: 'gold',
  pricePerGram: '5000',
  currency: 'LKR',
  asOf: '2026-03-01T10:00:00Z',
  source,
};

/** Synthetic household: all figures are invented for testing. */
export function sampleInput(overrides: Partial<CalculationInput> = {}): CalculationInput {
  return {
    assessmentDate: '2026-03-01',
    baseCurrency: 'LKR',
    assets: [
      { id: 'cash-1', category: 'cash_and_savings', value: { amount: '500000', currency: 'LKR' } },
      { id: 'gold-1', category: 'gold', value: { amount: '1000', currency: 'USD' } },
      { id: 'recv-1', category: 'receivables', value: { amount: '100000', currency: 'LKR' } },
    ],
    liabilities: [
      { id: 'debt-1', category: 'debt_due_now', value: { amount: '50000', currency: 'LKR' } },
      { id: 'bill-1', category: 'unpaid_bills', value: { amount: '20000', currency: 'LKR' } },
    ],
    exchangeRates: [USD_LKR],
    metalPrices: [GOLD_LKR],
    hawl: { userAttestsComplete: true },
    ...overrides,
  };
}

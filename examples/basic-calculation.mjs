// Run with: pnpm example
// A multi-currency calculation that meets nisab and completes hawl.
import { calculateZakat, summariseBreakdown } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report, source } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '750000', currency: 'LKR' } },
    { id: 'usd', category: 'cash_and_savings', value: { amount: '500', currency: 'USD' } },
  ],
  liabilities: [
    { id: 'loan', category: 'debt_due_now', value: { amount: '100000', currency: 'LKR' } },
  ],
  exchangeRates: [{ base: 'USD', quote: 'LKR', rate: '300', asOf: '2026-03-01T08:00:00Z', source }],
  metalPrices: [goldPrice],
  hawl: { userAttestsComplete: true },
};

report(
  'Basic multi-currency calculation',
  calculateZakat(input, illustrativeMethodology),
  summariseBreakdown,
);

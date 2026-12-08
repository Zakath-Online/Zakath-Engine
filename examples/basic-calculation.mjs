// Run with: pnpm example
//
// ILLUSTRATIVE ONLY. The methodology below uses arbitrary values to demonstrate the API.
// It is not a religious ruling and must not be used for real Zakat decisions.
import { calculateZakat, summariseBreakdown } from '../dist/index.js';

const source = { provider: 'manual-entry', retrievedAt: '2026-03-01T09:00:00Z' };

const illustrativeMethodology = {
  id: 'EXAMPLE-ONLY',
  version: '0.0.1',
  title: 'Illustrative example (not for religious use)',
  status: 'proposed',
  specificationRef: 'examples/basic-calculation.mjs',
  rate: '0.1',
  assetTreatment: {
    cash_and_savings: { treatment: 'include', proportion: '1' },
    gold: { treatment: 'include', proportion: '1' },
    silver: { treatment: 'include', proportion: '1' },
    shares_and_investments: { treatment: 'unresolved', note: 'Awaiting specification.' },
    cryptocurrency: { treatment: 'unresolved', note: 'Awaiting specification.' },
    business_assets: { treatment: 'unresolved', note: 'Awaiting specification.' },
    receivables: { treatment: 'unresolved', note: 'Awaiting specification.' },
  },
  liabilityTreatment: {
    debt_due_now: { treatment: 'deduct', proportion: '1' },
    debt_instalment_upcoming: { treatment: 'unresolved', note: 'Awaiting specification.' },
    business_payables: { treatment: 'unresolved', note: 'Awaiting specification.' },
    unpaid_bills: { treatment: 'unresolved', note: 'Awaiting specification.' },
    other: { treatment: 'unresolved', note: 'Awaiting specification.' },
  },
  nisab: { basis: 'gold', goldGrams: '100', comparison: 'gte' },
  hawl: { mode: 'user_attestation' },
};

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
  metalPrices: [
    { metal: 'gold', pricePerGram: '5000', currency: 'LKR', asOf: '2026-03-01T08:00:00Z', source },
  ],
  hawl: { userAttestsComplete: true },
};

const result = calculateZakat(input, illustrativeMethodology);
console.log(`Status: ${result.status} (authoritative: ${result.authoritative})`);
console.table(result.totals);
console.table(summariseBreakdown(result.breakdown));
for (const issue of result.issues)
  console.log(`[${issue.severity}] ${issue.code}: ${issue.message}`);

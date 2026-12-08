// Run with: pnpm build && node examples/stale-valuation.mjs
// A gold price older than the allowed age (24 hours by default) is rejected, not used.
import { calculateZakat } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '900000', currency: 'LKR' } },
  ],
  liabilities: [],
  metalPrices: [{ ...goldPrice, asOf: '2026-02-20T08:00:00Z' }],
  hawl: { userAttestsComplete: true },
};

report('Blocked by a stale gold price', calculateZakat(input, illustrativeMethodology));

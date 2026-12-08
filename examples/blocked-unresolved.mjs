// Run with: pnpm build && node examples/blocked-unresolved.mjs
// An asset in a category the methodology has not resolved blocks the calculation,
// instead of the engine guessing how to treat it.
import { calculateZakat } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '900000', currency: 'LKR' } },
    { id: 'coins', category: 'cryptocurrency', value: { amount: '200000', currency: 'LKR' } },
  ],
  liabilities: [],
  metalPrices: [goldPrice],
  hawl: { userAttestsComplete: true },
};

report('Blocked by an unresolved treatment', calculateZakat(input, illustrativeMethodology));

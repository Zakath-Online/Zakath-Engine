// Run with: pnpm build && node examples/hawl-not-complete.mjs
// The user does not attest that a full hawl has passed.
import { calculateZakat } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '900000', currency: 'LKR' } },
  ],
  liabilities: [],
  metalPrices: [goldPrice],
  hawl: { userAttestsComplete: false },
};

report('Hawl not complete', calculateZakat(input, illustrativeMethodology));

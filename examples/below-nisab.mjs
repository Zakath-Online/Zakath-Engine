// Run with: pnpm build && node examples/below-nisab.mjs
// Net wealth below the illustrative nisab (100 g of gold at 5,000 LKR/g = 500,000 LKR).
import { calculateZakat } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '300000', currency: 'LKR' } },
  ],
  liabilities: [],
  metalPrices: [goldPrice],
  hawl: { userAttestsComplete: true },
};

report('Below nisab', calculateZakat(input, illustrativeMethodology));

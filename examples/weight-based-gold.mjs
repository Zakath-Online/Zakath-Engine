// Run with: pnpm build && node examples/weight-based-gold.mjs
// Gold entered by weight is valued from a timestamped price, here quoted in USD and
// converted to the base currency. Grams are taken at the price's reference purity.
import { calculateZakat, summariseBreakdown } from '../dist/index.js';
import { illustrativeMethodology, report, source } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '400000', currency: 'LKR' } },
    { id: 'bangles', category: 'gold', label: 'Bangles', weight: { metal: 'gold', grams: '40' } },
  ],
  liabilities: [],
  exchangeRates: [{ base: 'USD', quote: 'LKR', rate: '300', asOf: '2026-03-01T08:00:00Z', source }],
  metalPrices: [
    { metal: 'gold', pricePerGram: '17', currency: 'USD', asOf: '2026-03-01T08:00:00Z', source },
  ],
  hawl: { userAttestsComplete: true },
};

const result = calculateZakat(input, illustrativeMethodology);
report('Gold entered by weight', result, summariseBreakdown);
const bangles = result.breakdown.find((line) => line.refId === 'bangles');
console.log('Bangles valued at', bangles?.original, 'using', bangles?.metalValuation);

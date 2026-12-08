// Run with: pnpm build && node examples/security-holding.mjs
// Units of a fund are valued from a timestamped unit price, here quoted in USD and
// converted to the base currency. The holding is valued and shown in the breakdown,
// but the result is blocked: the illustrative methodology leaves shares unresolved,
// because how shares are treated (full value or look-through) awaits scholarly review.
import { calculateZakat, summariseBreakdown } from '../dist/index.js';
import { goldPrice, illustrativeMethodology, report, source } from './shared/illustrative.mjs';

const input = {
  assessmentDate: '2026-03-01',
  baseCurrency: 'LKR',
  assets: [
    { id: 'bank', category: 'cash_and_savings', value: { amount: '400000', currency: 'LKR' } },
    {
      id: 'fund',
      category: 'shares_and_investments',
      label: 'Index fund',
      holding: { instrument: 'EXAMPLE:FUND', quantity: '12.5' },
    },
  ],
  liabilities: [],
  exchangeRates: [{ base: 'USD', quote: 'LKR', rate: '300', asOf: '2026-03-01T08:00:00Z', source }],
  metalPrices: [goldPrice],
  // Invented instrument and price, for illustration only.
  securityPrices: [
    {
      instrument: 'EXAMPLE:FUND',
      price: '40',
      currency: 'USD',
      asOf: '2026-03-01T08:00:00Z',
      source,
    },
  ],
  hawl: { userAttestsComplete: true },
};

const result = calculateZakat(input, illustrativeMethodology);
report('Fund units entered by quantity', result, summariseBreakdown);
const fund = result.breakdown.find((line) => line.refId === 'fund');
console.log(
  'Fund valued at',
  fund?.converted,
  input.baseCurrency,
  'using',
  fund?.securityValuation,
);

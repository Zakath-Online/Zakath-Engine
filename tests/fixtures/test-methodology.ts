import type { MethodologyConfig } from '../../src/index.js';

/**
 * TEST FIXTURE ONLY — NOT A RELIGIOUS RULING.
 *
 * Values are deliberately arbitrary (rate 0.1, nisab 100 g) so that no test can be mistaken
 * for an assertion about Zakat law. They exercise engine mechanics, nothing more.
 */
export const TEST_METHODOLOGY: MethodologyConfig = {
  id: 'TEST-FIXTURE-0001',
  version: '0.0.1',
  title: 'Synthetic engine test fixture (not for religious use)',
  status: 'proposed',
  specificationRef: 'tests/fixtures/test-methodology.ts',
  rate: '0.1',
  assetTreatment: {
    cash_and_savings: { treatment: 'include', proportion: '1' },
    gold: { treatment: 'include', proportion: '1' },
    silver: { treatment: 'include', proportion: '1' },
    shares_and_investments: { treatment: 'exclude' },
    cryptocurrency: { treatment: 'unresolved', note: 'Synthetic unresolved category for tests.' },
    business_assets: { treatment: 'include', proportion: '1' },
    receivables: { treatment: 'include', proportion: '0.5' },
  },
  liabilityTreatment: {
    debt_due_now: { treatment: 'deduct', proportion: '1' },
    debt_instalment_upcoming: { treatment: 'deduct', proportion: '1' },
    business_payables: { treatment: 'deduct', proportion: '1' },
    unpaid_bills: { treatment: 'not_deductible' },
    other: { treatment: 'unresolved', note: 'Synthetic unresolved liability for tests.' },
  },
  nisab: { basis: 'gold', goldGrams: '100', comparison: 'gte' },
  hawl: { mode: 'user_attestation' },
};

export function withMethodology(patch: Partial<MethodologyConfig>): MethodologyConfig {
  return { ...TEST_METHODOLOGY, ...patch };
}

// ILLUSTRATIVE ONLY. Shared by the examples in this folder.
// These values are arbitrary and exist to demonstrate the API. They are not religious
// rulings and must not be used for real Zakat decisions.

export const source = { provider: 'manual-entry', retrievedAt: '2026-03-01T09:00:00Z' };

const unresolved = { treatment: 'unresolved', note: 'Awaiting specification.' };

export const illustrativeMethodology = {
  id: 'EXAMPLE-ONLY',
  version: '0.0.1',
  title: 'Illustrative example (not for religious use)',
  status: 'proposed',
  specificationRef: 'examples/shared/illustrative.mjs',
  rate: '0.1',
  assetTreatment: {
    cash_and_savings: { treatment: 'include', proportion: '1' },
    gold: { treatment: 'include', proportion: '1' },
    silver: { treatment: 'include', proportion: '1' },
    shares_and_investments: unresolved,
    cryptocurrency: unresolved,
    business_assets: unresolved,
    receivables: unresolved,
  },
  liabilityTreatment: {
    debt_due_now: { treatment: 'deduct', proportion: '1' },
    debt_instalment_upcoming: unresolved,
    business_payables: unresolved,
    unpaid_bills: unresolved,
    other: unresolved,
  },
  nisab: { basis: 'gold', goldGrams: '100', comparison: 'gte' },
  hawl: { mode: 'user_attestation' },
};

export const goldPrice = {
  metal: 'gold',
  pricePerGram: '5000',
  currency: 'LKR',
  asOf: '2026-03-01T08:00:00Z',
  source,
};

/** Prints a result in a compact, readable form. */
export function report(title, result, summarise) {
  console.log(`\n=== ${title} ===`);
  console.log(`Status: ${result.status} (authoritative: ${result.authoritative})`);
  console.table(result.totals);
  if (summarise) console.table(summarise(result.breakdown));
  for (const issue of result.issues)
    console.log(`[${issue.severity}] ${issue.code}: ${issue.message}`);
}

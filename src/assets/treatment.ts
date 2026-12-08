import type { AssetCategory, AssetTreatment, Issue, MethodologyConfig } from '../types/index.js';
import { D, toDecimal, type Dec } from '../utils/decimal.js';

export type AppliedTreatment =
  | { ok: true; contribution: Dec; treatment: AssetTreatment['treatment']; proportion?: string }
  | { ok: false; issue: Issue };

/** Applies the methodology's treatment for an asset category to a converted value. */
export function applyAssetTreatment(
  category: AssetCategory,
  value: Dec,
  methodology: MethodologyConfig,
  path: string,
): AppliedTreatment {
  const t = methodology.assetTreatment[category];
  switch (t.treatment) {
    case 'include':
      return {
        ok: true,
        treatment: 'include',
        proportion: t.proportion,
        contribution: value.times(toDecimal(t.proportion)),
      };
    case 'exclude':
      return { ok: true, treatment: 'exclude', contribution: new D(0) };
    case 'unresolved':
      return {
        ok: false,
        issue: {
          code: 'CATEGORY_TREATMENT_UNRESOLVED',
          severity: 'error',
          path,
          message: `Methodology ${methodology.id} has no resolved treatment for "${category}": ${t.note}`,
        },
      };
  }
}

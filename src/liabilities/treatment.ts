import type {
  Issue,
  LiabilityCategory,
  LiabilityTreatment,
  MethodologyConfig,
} from '../types/index.js';
import { D, toDecimal, type Dec } from '../utils/decimal.js';

export type AppliedDeduction =
  | { ok: true; deduction: Dec; treatment: LiabilityTreatment['treatment']; proportion?: string }
  | { ok: false; issue: Issue };

/**
 * Applies the methodology's deductibility rule. Nothing is deductible unless the
 * methodology says so explicitly.
 */
export function applyLiabilityTreatment(
  category: LiabilityCategory,
  value: Dec,
  methodology: MethodologyConfig,
  path: string,
): AppliedDeduction {
  const t = methodology.liabilityTreatment[category];
  switch (t.treatment) {
    case 'deduct':
      return {
        ok: true,
        treatment: 'deduct',
        proportion: t.proportion,
        deduction: value.times(toDecimal(t.proportion)),
      };
    case 'not_deductible':
      return { ok: true, treatment: 'not_deductible', deduction: new D(0) };
    case 'unresolved':
      return {
        ok: false,
        issue: {
          code: 'CATEGORY_TREATMENT_UNRESOLVED',
          severity: 'error',
          path,
          message: `Methodology ${methodology.id} has no resolved treatment for liability "${category}": ${t.note}`,
        },
      };
  }
}

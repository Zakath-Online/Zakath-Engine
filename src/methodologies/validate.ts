import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  METHODOLOGY_STATUSES,
  type Issue,
  type MethodologyConfig,
} from '../types/index.js';
import { isDecimalString, toDecimal } from '../utils/decimal.js';

const SEMVER = /^\d+\.\d+\.\d+$/;

function invalid(path: string, message: string): Issue {
  return { code: 'METHODOLOGY_INVALID', severity: 'error', message, path };
}

function checkProportion(value: unknown, path: string, issues: Issue[]): void {
  if (!isDecimalString(value)) {
    issues.push(invalid(path, 'Proportion must be a decimal string.'));
    return;
  }
  const d = toDecimal(value);
  if (d.lt(0) || d.gt(1)) issues.push(invalid(path, 'Proportion must be between 0 and 1.'));
}

/**
 * Structural validation of a methodology configuration. It checks shape and ranges only;
 * it does not, and cannot, judge whether the religious content is correct.
 */
export function validateMethodology(config: MethodologyConfig): Issue[] {
  const issues: Issue[] = [];

  if (!config.id.trim()) issues.push(invalid('methodology.id', 'Identifier is required.'));
  if (!SEMVER.test(config.version)) {
    issues.push(invalid('methodology.version', 'Version must be semantic (x.y.z).'));
  }
  if (!METHODOLOGY_STATUSES.includes(config.status)) {
    issues.push(invalid('methodology.status', `Unknown status "${config.status as string}".`));
  }
  if (!config.specificationRef.trim()) {
    issues.push(invalid('methodology.specificationRef', 'A specification reference is required.'));
  }

  if (!isDecimalString(config.rate)) {
    issues.push(invalid('methodology.rate', 'Rate must be a decimal string.'));
  } else {
    const rate = toDecimal(config.rate);
    if (rate.lte(0) || rate.gt(1)) {
      issues.push(invalid('methodology.rate', 'Rate must be greater than 0 and at most 1.'));
    }
  }

  for (const category of ASSET_CATEGORIES) {
    const t = config.assetTreatment[category] as
      MethodologyConfig['assetTreatment'][typeof category] | undefined;
    const path = `methodology.assetTreatment.${category}`;
    if (!t) issues.push(invalid(path, 'Every asset category needs an explicit treatment.'));
    else if (t.treatment === 'include') checkProportion(t.proportion, `${path}.proportion`, issues);
  }

  for (const category of LIABILITY_CATEGORIES) {
    const t = config.liabilityTreatment[category] as
      MethodologyConfig['liabilityTreatment'][typeof category] | undefined;
    const path = `methodology.liabilityTreatment.${category}`;
    if (!t) issues.push(invalid(path, 'Every liability category needs an explicit treatment.'));
    else if (t.treatment === 'deduct') checkProportion(t.proportion, `${path}.proportion`, issues);
  }

  const nisab = config.nisab;
  if (nisab.basis !== 'unresolved') {
    const needsGold = nisab.basis !== 'silver';
    const needsSilver = nisab.basis !== 'gold';
    for (const [needed, grams, metal] of [
      [needsGold, nisab.goldGrams, 'gold'],
      [needsSilver, nisab.silverGrams, 'silver'],
    ] as const) {
      if (!needed) continue;
      if (!isDecimalString(grams) || toDecimal(grams).lte(0)) {
        issues.push(
          invalid(`methodology.nisab.${metal}Grams`, `A positive ${metal} weight is required.`),
        );
      }
    }
  }

  return issues;
}

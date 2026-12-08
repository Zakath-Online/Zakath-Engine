import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  type AssetEntry,
  type CalculationInput,
  type Issue,
  type MonetaryAmount,
} from '../types/index.js';
import { isCurrencyCode } from '../utils/currency.js';
import { isIsoDate, parseIsoDateTime } from '../utils/dates.js';
import { isDecimalString, toDecimal } from '../utils/decimal.js';

const METALS: readonly string[] = ['gold', 'silver'];

function bad(path: string, message: string): Issue {
  return { code: 'INVALID_INPUT', severity: 'error', path, message };
}

function checkAmount(value: MonetaryAmount, path: string, issues: Issue[]): void {
  if (!isDecimalString(value.amount)) {
    issues.push(bad(`${path}.amount`, 'Amount must be a plain decimal string.'));
  } else if (toDecimal(value.amount).lt(0)) {
    issues.push(bad(`${path}.amount`, 'Amount cannot be negative.'));
  }
  if (!isCurrencyCode(value.currency)) {
    issues.push(bad(`${path}.currency`, 'Currency must be an ISO 4217 code.'));
  }
}

function checkHolding(asset: AssetEntry, path: string, issues: Issue[]): void {
  const { holding } = asset;
  if (holding === undefined) return;
  if (asset.category !== 'shares_and_investments') {
    issues.push(
      bad(`${path}.holding`, 'A holding must use the "shares_and_investments" category.'),
    );
  }
  if (typeof holding.instrument !== 'string' || holding.instrument.trim() === '') {
    issues.push(bad(`${path}.holding.instrument`, 'Instrument is required.'));
  }
  if (!isDecimalString(holding.quantity)) {
    issues.push(bad(`${path}.holding.quantity`, 'Quantity must be a plain decimal string.'));
  } else if (toDecimal(holding.quantity).lt(0)) {
    issues.push(bad(`${path}.holding.quantity`, 'Quantity cannot be negative.'));
  }
}

function checkAssetValue(asset: AssetEntry, path: string, issues: Issue[]): void {
  const given = [asset.value, asset.weight, asset.holding].filter((v) => v !== undefined);
  if (given.length !== 1) {
    issues.push(bad(path, 'An asset needs exactly one of value, weight or holding.'));
    return;
  }
  if (asset.value !== undefined) {
    checkAmount(asset.value, `${path}.value`, issues);
    return;
  }
  if (asset.holding !== undefined) {
    checkHolding(asset, path, issues);
    return;
  }
  const { weight } = asset;
  if (!METALS.includes(weight.metal)) {
    issues.push(bad(`${path}.weight.metal`, 'Metal must be gold or silver.'));
  } else if (weight.metal !== asset.category) {
    issues.push(
      bad(
        `${path}.weight.metal`,
        `A ${weight.metal} weight must use the "${weight.metal}" category.`,
      ),
    );
  }
  if (!isDecimalString(weight.grams)) {
    issues.push(bad(`${path}.weight.grams`, 'Grams must be a plain decimal string.'));
  } else if (toDecimal(weight.grams).lt(0)) {
    issues.push(bad(`${path}.weight.grams`, 'Grams cannot be negative.'));
  }
}

/** Structural validation of calculation input. Returns all problems found, not just the first. */
export function validateInput(input: CalculationInput): Issue[] {
  const issues: Issue[] = [];
  if (!isIsoDate(input.assessmentDate)) {
    issues.push(bad('assessmentDate', 'Assessment date must be YYYY-MM-DD.'));
  }
  if (!isCurrencyCode(input.baseCurrency)) {
    issues.push(bad('baseCurrency', 'Base currency must be an ISO 4217 code.'));
  }

  const ids = new Set<string>();
  const checkId = (id: string, path: string): void => {
    if (!id) issues.push(bad(path, 'Entry id is required.'));
    else if (ids.has(id)) issues.push(bad(path, `Duplicate entry id "${id}".`));
    ids.add(id);
  };

  input.assets.forEach((a, i) => {
    const path = `assets.${i}`;
    checkId(a.id, `${path}.id`);
    if (!ASSET_CATEGORIES.includes(a.category))
      issues.push(bad(`${path}.category`, 'Unknown asset category.'));
    checkAssetValue(a, path, issues);
  });
  input.liabilities.forEach((l, i) => {
    const path = `liabilities.${i}`;
    checkId(l.id, `${path}.id`);
    if (!LIABILITY_CATEGORIES.includes(l.category))
      issues.push(bad(`${path}.category`, 'Unknown liability category.'));
    checkAmount(l.value, `${path}.value`, issues);
  });

  input.exchangeRates?.forEach((r, i) => {
    const path = `exchangeRates.${i}`;
    if (!isCurrencyCode(r.base) || !isCurrencyCode(r.quote))
      issues.push(bad(path, 'Invalid currency pair.'));
    if (!isDecimalString(r.rate))
      issues.push(bad(`${path}.rate`, 'Rate must be a decimal string.'));
    if (!parseIsoDateTime(r.asOf))
      issues.push(bad(`${path}.asOf`, 'asOf must be an ISO date-time with timezone.'));
  });
  input.metalPrices?.forEach((p, i) => {
    const path = `metalPrices.${i}`;
    if (!isDecimalString(p.pricePerGram) || toDecimal(p.pricePerGram).lte(0)) {
      issues.push(bad(`${path}.pricePerGram`, 'Price must be a positive decimal string.'));
    }
    if (!isCurrencyCode(p.currency)) issues.push(bad(`${path}.currency`, 'Invalid currency.'));
    if (!parseIsoDateTime(p.asOf))
      issues.push(bad(`${path}.asOf`, 'asOf must be an ISO date-time with timezone.'));
  });
  input.securityPrices?.forEach((p, i) => {
    const path = `securityPrices.${i}`;
    if (typeof p.instrument !== 'string' || p.instrument.trim() === '') {
      issues.push(bad(`${path}.instrument`, 'Instrument is required.'));
    }
    if (!isDecimalString(p.price) || toDecimal(p.price).lte(0)) {
      issues.push(bad(`${path}.price`, 'Price must be a positive decimal string.'));
    }
    if (!isCurrencyCode(p.currency)) issues.push(bad(`${path}.currency`, 'Invalid currency.'));
    if (!parseIsoDateTime(p.asOf))
      issues.push(bad(`${path}.asOf`, 'asOf must be an ISO date-time with timezone.'));
  });
  if (input.hawl?.startDate !== undefined && !isIsoDate(input.hawl.startDate)) {
    issues.push(bad('hawl.startDate', 'Hawl start date must be YYYY-MM-DD.'));
  }
  return issues;
}

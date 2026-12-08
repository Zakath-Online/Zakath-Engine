import { applyAssetTreatment } from '../assets/treatment.js';
import { evaluateHawl } from '../hawl/evaluate.js';
import { applyLiabilityTreatment } from '../liabilities/treatment.js';
import { validateMethodology } from '../methodologies/validate.js';
import { computeNisabThreshold, meetsNisab } from '../nisab/threshold.js';
import type {
  AssetEntry,
  BreakdownLine,
  CalculationInput,
  CalculationOptions,
  CalculationResult,
  CalculationStatus,
  CalculationTotals,
  ExchangeRate,
  Issue,
  LiabilityEntry,
  MethodologyConfig,
  MetalPrice,
  RoundingOptions,
  SecurityPrice,
} from '../types/index.js';
import { minorUnitsFor } from '../utils/currency.js';
import { roundTo, sum, toDecimal, toPlain, type Dec } from '../utils/decimal.js';
import { convertToBase, type ValuationContext } from '../valuations/convert.js';
import { valueMetalWeight } from '../valuations/metal.js';
import { valueSecurityHolding } from '../valuations/security.js';
import { ENGINE_VERSION, RESULT_SCHEMA_VERSION } from '../version.js';
import { validateInput } from './validate-input.js';

export const DEFAULT_ROUNDING_MODE = 'half_up';
export const DEFAULT_MAX_VALUATION_AGE_HOURS = 24;

function resolveRounding(
  input: CalculationInput,
  options: CalculationOptions,
  issues: Issue[],
): Required<RoundingOptions> | null {
  const mode = options.rounding?.mode ?? DEFAULT_ROUNDING_MODE;
  const scale =
    options.rounding?.scale ?? minorUnitsFor(input.baseCurrency, options.currencyMinorUnits);
  if (scale === undefined) {
    issues.push({
      code: 'CURRENCY_MINOR_UNITS_UNKNOWN',
      severity: 'error',
      path: 'baseCurrency',
      message: `Minor units for ${input.baseCurrency} are unknown; pass rounding.scale or currencyMinorUnits.`,
    });
    return null;
  }
  return { mode, scale };
}

function checkMethodology(methodology: MethodologyConfig | null, issues: Issue[]): boolean {
  if (!methodology) {
    issues.push({
      code: 'METHODOLOGY_NOT_SELECTED',
      severity: 'error',
      message: 'No methodology was supplied. The engine does not assume a default methodology.',
    });
    return false;
  }
  const errors = validateMethodology(methodology);
  issues.push(...errors);
  if (methodology.status === 'deprecated') {
    issues.push({
      code: 'METHODOLOGY_DEPRECATED',
      severity: 'error',
      path: 'methodology.status',
      message: `Methodology ${methodology.id}@${methodology.version} is deprecated.`,
    });
    return false;
  }
  if (methodology.status !== 'approved') {
    issues.push({
      code: 'METHODOLOGY_NOT_APPROVED',
      severity: 'warning',
      path: 'methodology.status',
      message: `Methodology ${methodology.id} has status "${methodology.status}". Results are not authoritative.`,
    });
  }
  return errors.length === 0;
}

type Entry = { kind: 'asset'; entry: AssetEntry } | { kind: 'liability'; entry: LiabilityEntry };

interface LineContext {
  ctx: ValuationContext;
  metalPrices: readonly MetalPrice[];
  securityPrices: readonly SecurityPrice[];
  methodology: MethodologyConfig | null;
  issues: Issue[];
  ratesUsed: Set<ExchangeRate>;
  metalPricesUsed: Set<MetalPrice>;
  securityPricesUsed: Set<SecurityPrice>;
}

/** Values an entry in the base currency, filling in the breakdown line as it goes. */
function valueEntry(
  item: Entry,
  path: string,
  line: BreakdownLine,
  lc: LineContext,
): Dec | undefined {
  const weight = item.kind === 'asset' ? item.entry.weight : undefined;
  if (weight) {
    line.weight = weight;
    const v = valueMetalWeight(
      weight.metal,
      weight.grams,
      lc.metalPrices,
      lc.ctx,
      `${path}.weight`,
      'a weight-based asset',
    );
    if (!v.ok) {
      lc.issues.push(v.issue);
      return undefined;
    }
    const { price } = v;
    line.original = {
      amount: toPlain(toDecimal(price.pricePerGram).times(toDecimal(weight.grams))),
      currency: price.currency,
    };
    line.metalValuation = {
      pricePerGram: price.pricePerGram,
      currency: price.currency,
      asOf: price.asOf,
      provider: price.source.provider,
    };
    lc.metalPricesUsed.add(price);
    if (v.rateUsed) lc.ratesUsed.add(v.rateUsed);
    return v.value;
  }

  const holding = item.kind === 'asset' ? item.entry.holding : undefined;
  if (holding) {
    line.holding = holding;
    const v = valueSecurityHolding(holding, lc.securityPrices, lc.ctx, `${path}.holding`);
    if (!v.ok) {
      lc.issues.push(v.issue);
      return undefined;
    }
    const { price } = v;
    line.original = {
      amount: toPlain(toDecimal(price.price).times(toDecimal(holding.quantity))),
      currency: price.currency,
    };
    line.securityValuation = {
      price: price.price,
      currency: price.currency,
      asOf: price.asOf,
      provider: price.source.provider,
    };
    lc.securityPricesUsed.add(price);
    if (v.rateUsed) lc.ratesUsed.add(v.rateUsed);
    return v.value;
  }

  const value = item.entry.value;
  if (value === undefined) return undefined; // rejected earlier by validateInput
  line.original = value;
  const conv = convertToBase(value, lc.ctx, `${path}.value`);
  if (!conv.ok) {
    lc.issues.push(conv.issue);
    return undefined;
  }
  if (conv.detail) line.conversion = conv.detail;
  if (conv.rateUsed) lc.ratesUsed.add(conv.rateUsed);
  return conv.value;
}

function buildLine(
  item: Entry,
  index: number,
  lc: LineContext,
): { line: BreakdownLine; contribution?: Dec; converted?: Dec } {
  const { entry, kind } = item;
  const path = `${kind === 'asset' ? 'assets' : 'liabilities'}.${index}`;
  const line: BreakdownLine = { kind, refId: entry.id, category: entry.category };
  if (entry.label !== undefined) line.label = entry.label;

  const converted = valueEntry(item, path, line, lc);
  if (converted === undefined) return { line };
  line.converted = toPlain(converted);
  const { methodology } = lc;
  if (!methodology) return { line, converted };

  const applied =
    item.kind === 'asset'
      ? applyAssetTreatment(item.entry.category, converted, methodology, `${path}.category`)
      : applyLiabilityTreatment(item.entry.category, converted, methodology, `${path}.category`);
  if (!applied.ok) {
    lc.issues.push(applied.issue);
    return { line, converted };
  }
  const amount = 'contribution' in applied ? applied.contribution : applied.deduction;
  line.treatment = applied.treatment;
  if (applied.proportion !== undefined) line.proportion = applied.proportion;
  line.contribution = toPlain(amount);
  return { line, converted, contribution: amount };
}

/** Sums values only if every entry produced one. */
function sumIfComplete(values: readonly (Dec | undefined)[]): Dec | undefined {
  return values.every((v): v is Dec => v !== undefined) ? sum(values) : undefined;
}

/**
 * Runs a deterministic Zakat calculation.
 *
 * The engine never fills gaps with assumptions: a missing methodology, an unresolved
 * treatment, a missing or stale valuation, or an undeclared hawl produces status
 * `blocked` with explanatory issues. Identical input, methodology and options always
 * produce an identical result.
 */
export function calculateZakat(
  input: CalculationInput,
  methodology: MethodologyConfig | null,
  options: CalculationOptions = {},
): CalculationResult {
  const issues: Issue[] = [];
  const ratesUsed = new Set<ExchangeRate>();
  const metalPricesUsed = new Set<MetalPrice>();
  const securityPricesUsed = new Set<SecurityPrice>();

  const result = (
    status: CalculationStatus,
    extra: Partial<CalculationResult> = {},
  ): CalculationResult => ({
    status,
    authoritative: status !== 'blocked' && methodology?.status === 'approved',
    engineVersion: ENGINE_VERSION,
    resultSchemaVersion: RESULT_SCHEMA_VERSION,
    methodology: methodology
      ? { id: methodology.id, version: methodology.version, status: methodology.status }
      : null,
    assessmentDate: input.assessmentDate,
    baseCurrency: input.baseCurrency,
    rounding: null,
    totals: {},
    breakdown: [],
    issues,
    valuationsUsed: {
      exchangeRates: [...ratesUsed],
      metalPrices: [...metalPricesUsed],
      securityPrices: [...securityPricesUsed],
    },
    ...extra,
  });

  issues.push(...validateInput(input));
  if (issues.length > 0) return result('blocked');

  const rounding = resolveRounding(input, options, issues);
  const usable = checkMethodology(methodology, issues) ? methodology : null;

  const ctx: ValuationContext = {
    baseCurrency: input.baseCurrency,
    exchangeRates: input.exchangeRates ?? [],
    referenceTime: new Date(options.valuationReferenceTime ?? `${input.assessmentDate}T12:00:00Z`),
    maxAgeHours: options.maxValuationAgeHours ?? DEFAULT_MAX_VALUATION_AGE_HOURS,
  };

  const lc: LineContext = {
    ctx,
    metalPrices: input.metalPrices ?? [],
    securityPrices: input.securityPrices ?? [],
    methodology: usable,
    issues,
    ratesUsed,
    metalPricesUsed,
    securityPricesUsed,
  };
  const assets = input.assets.map((entry, i) => buildLine({ kind: 'asset', entry }, i, lc));
  const liabilities = input.liabilities.map((entry, i) =>
    buildLine({ kind: 'liability', entry }, i, lc),
  );

  const gross = sumIfComplete(assets.map((a) => a.converted));
  const included = usable ? sumIfComplete(assets.map((a) => a.contribution)) : undefined;
  const deductions = usable ? sumIfComplete(liabilities.map((l) => l.contribution)) : undefined;
  const net = included && deductions ? included.minus(deductions) : undefined;

  let threshold: Dec | undefined;
  let comparison: 'gte' | 'gt' = 'gte';
  let hawlState: 'complete' | 'not_complete' | undefined;
  if (usable) {
    if (usable.nisab.basis === 'unresolved') {
      issues.push({
        code: 'NISAB_UNRESOLVED',
        severity: 'error',
        path: 'methodology.nisab',
        message: usable.nisab.note,
      });
    } else {
      const nisab = computeNisabThreshold(usable.nisab, input.metalPrices ?? [], ctx);
      if (nisab.ok) {
        threshold = nisab.threshold;
        comparison = usable.nisab.comparison;
        for (const price of nisab.pricesUsed) metalPricesUsed.add(price);
        for (const rate of nisab.ratesUsed) ratesUsed.add(rate);
      } else {
        issues.push(...nisab.issues);
      }
    }
    const hawl = evaluateHawl(usable.hawl, input.hawl);
    if (hawl.state === 'blocked') issues.push(hawl.issue);
    else hawlState = hawl.state;
  }

  const fmt = (v: Dec | undefined): string | undefined =>
    v === undefined ? undefined : rounding ? roundTo(v, rounding.scale, rounding.mode) : toPlain(v);
  const totals: CalculationTotals = {};
  const assign = (key: keyof CalculationTotals, v: Dec | undefined): void => {
    const s = fmt(v);
    if (s !== undefined) totals[key] = s;
  };
  assign('grossAssets', gross);
  assign('includedAssets', included);
  assign('deductions', deductions);
  assign('netZakatable', net);
  assign('nisabThreshold', threshold);

  const breakdown = [...assets, ...liabilities].map((x) => x.line);
  const hasErrors = issues.some((i) => i.severity === 'error');

  if (hasErrors || !usable || !net || !threshold || !hawlState || !rounding) {
    return result('blocked', { rounding, totals, breakdown });
  }
  if (hawlState === 'not_complete') {
    return result('hawl_not_complete', { rounding, totals, breakdown });
  }
  if (!meetsNisab(net, threshold, comparison)) {
    assign('zakatDue', toDecimal('0'));
    return result('below_nisab', { rounding, totals, breakdown });
  }
  assign('zakatDue', net.times(toDecimal(usable.rate)));
  return result('computed', { rounding, totals, breakdown });
}

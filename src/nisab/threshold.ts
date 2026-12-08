import type { ExchangeRate, Issue, Metal, MetalPrice, NisabRule } from '../types/index.js';
import type { Dec } from '../utils/decimal.js';
import type { ValuationContext } from '../valuations/convert.js';
import { valueMetalWeight } from '../valuations/metal.js';

export type NisabOutcome =
  | { ok: true; threshold: Dec; pricesUsed: MetalPrice[]; ratesUsed: ExchangeRate[] }
  | { ok: false; issues: Issue[] };

/**
 * Computes the nisab threshold in the base currency from the methodology's rule and
 * supplied metal prices. The weights come from the methodology; none are assumed here.
 */
export function computeNisabThreshold(
  rule: Exclude<NisabRule, { basis: 'unresolved' }>,
  prices: readonly MetalPrice[],
  ctx: ValuationContext,
): NisabOutcome {
  const metals: Metal[] =
    rule.basis === 'lower_of_gold_and_silver' ? ['gold', 'silver'] : [rule.basis];

  const issues: Issue[] = [];
  const values: { value: Dec; price: MetalPrice; rateUsed?: ExchangeRate }[] = [];
  for (const metal of metals) {
    const grams = metal === 'gold' ? rule.goldGrams : rule.silverGrams;
    if (grams === undefined) {
      issues.push({
        code: 'METHODOLOGY_INVALID',
        severity: 'error',
        path: `methodology.nisab.${metal}Grams`,
        message: `Nisab basis "${rule.basis}" requires ${metal}Grams.`,
      });
      continue;
    }
    const r = valueMetalWeight(metal, grams, prices, ctx, `metalPrices.${metal}`, 'nisab');
    if (r.ok) values.push(r);
    else issues.push(r.issue);
  }
  if (issues.length > 0) return { ok: false, issues };

  const lowest = values.reduce((min, v) => (v.value.lt(min.value) ? v : min));
  return {
    ok: true,
    threshold: lowest.value,
    pricesUsed: values.map((v) => v.price),
    ratesUsed: values.flatMap((v) => (v.rateUsed ? [v.rateUsed] : [])),
  };
}

export function meetsNisab(net: Dec, threshold: Dec, comparison: 'gte' | 'gt'): boolean {
  return comparison === 'gte' ? net.gte(threshold) : net.gt(threshold);
}

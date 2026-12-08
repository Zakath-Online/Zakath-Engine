import type { Issue, Metal, MetalPrice, NisabRule } from '../types/index.js';
import { checkFreshness, convertToBase, type ValuationContext } from '../valuations/convert.js';
import { toDecimal, type Dec } from '../utils/decimal.js';

export type NisabOutcome =
  { ok: true; threshold: Dec; pricesUsed: MetalPrice[] } | { ok: false; issues: Issue[] };

function metalValue(
  metal: Metal,
  grams: string,
  prices: readonly MetalPrice[],
  ctx: ValuationContext,
): { ok: true; value: Dec; price: MetalPrice } | { ok: false; issue: Issue } {
  const path = `metalPrices.${metal}`;
  const price = prices.find((p) => p.metal === metal);
  if (!price) {
    return {
      ok: false,
      issue: {
        code: 'METAL_PRICE_MISSING',
        severity: 'error',
        path,
        message: `A ${metal} price is required for nisab.`,
      },
    };
  }
  const stale = checkFreshness(price.asOf, ctx, path, `${metal} price`);
  if (stale) return { ok: false, issue: stale };

  const perGram = convertToBase(
    { amount: price.pricePerGram, currency: price.currency },
    ctx,
    path,
  );
  if (!perGram.ok) return perGram;
  return { ok: true, value: perGram.value.times(toDecimal(grams)), price };
}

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
  const values: { value: Dec; price: MetalPrice }[] = [];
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
    const r = metalValue(metal, grams, prices, ctx);
    if (r.ok) values.push(r);
    else issues.push(r.issue);
  }
  if (issues.length > 0) return { ok: false, issues };

  const lowest = values.reduce((min, v) => (v.value.lt(min.value) ? v : min));
  return { ok: true, threshold: lowest.value, pricesUsed: values.map((v) => v.price) };
}

export function meetsNisab(net: Dec, threshold: Dec, comparison: 'gte' | 'gt'): boolean {
  return comparison === 'gte' ? net.gte(threshold) : net.gt(threshold);
}

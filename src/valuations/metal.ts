import type { ExchangeRate, Issue, Metal, MetalPrice } from '../types/index.js';
import { toDecimal, type Dec } from '../utils/decimal.js';
import { checkFreshness, convertToBase, type ValuationContext } from './convert.js';

export type MetalValuation =
  | { ok: true; value: Dec; price: MetalPrice; rateUsed?: ExchangeRate }
  | { ok: false; issue: Issue };

/**
 * Values a weight of metal in the base currency from a supplied, fresh price.
 * The price is per gram of whatever reference purity its source states; no purity
 * adjustment is made here, because how purity counts is a methodology question.
 */
export function valueMetalWeight(
  metal: Metal,
  grams: string,
  prices: readonly MetalPrice[],
  ctx: ValuationContext,
  path: string,
  purpose: string,
): MetalValuation {
  const price = prices.find((p) => p.metal === metal);
  if (!price) {
    return {
      ok: false,
      issue: {
        code: 'METAL_PRICE_MISSING',
        severity: 'error',
        path,
        message: `A ${metal} price is required for ${purpose}.`,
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
  const valuation: MetalValuation = {
    ok: true,
    value: perGram.value.times(toDecimal(grams)),
    price,
  };
  if (perGram.rateUsed) valuation.rateUsed = perGram.rateUsed;
  return valuation;
}

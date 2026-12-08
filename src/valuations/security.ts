import type { ExchangeRate, Issue, SecurityHolding, SecurityPrice } from '../types/index.js';
import { toDecimal, type Dec } from '../utils/decimal.js';
import { checkFreshness, convertToBase, type ValuationContext } from './convert.js';

export type SecurityValuation =
  | { ok: true; value: Dec; price: SecurityPrice; rateUsed?: ExchangeRate }
  | { ok: false; issue: Issue };

/**
 * Values a holding in the base currency at a supplied, fresh unit price. This is market
 * value only; whether shares count at full value or look-through is a methodology question.
 */
export function valueSecurityHolding(
  holding: SecurityHolding,
  prices: readonly SecurityPrice[],
  ctx: ValuationContext,
  path: string,
): SecurityValuation {
  const price = prices.find((p) => p.instrument === holding.instrument);
  if (!price) {
    return {
      ok: false,
      issue: {
        code: 'SECURITY_PRICE_MISSING',
        severity: 'error',
        path,
        message: `A price for ${holding.instrument} is required to value this holding.`,
      },
    };
  }
  const stale = checkFreshness(price.asOf, ctx, path, `${holding.instrument} price`);
  if (stale) return { ok: false, issue: stale };

  const unit = convertToBase({ amount: price.price, currency: price.currency }, ctx, path);
  if (!unit.ok) return unit;
  const valuation: SecurityValuation = {
    ok: true,
    value: unit.value.times(toDecimal(holding.quantity)),
    price,
  };
  if (unit.rateUsed) valuation.rateUsed = unit.rateUsed;
  return valuation;
}

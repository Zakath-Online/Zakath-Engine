import type {
  CurrencyCode,
  ExchangeRate,
  Issue,
  IsoDateTime,
  MonetaryAmount,
} from '../types/index.js';
import { hoursBetween, parseIsoDateTime } from '../utils/dates.js';
import { D, toDecimal, toPlain, type Dec } from '../utils/decimal.js';

export interface ValuationContext {
  baseCurrency: CurrencyCode;
  exchangeRates: readonly ExchangeRate[];
  referenceTime: Date;
  maxAgeHours: number;
}

export interface ConversionDetail {
  rate: string;
  inverted: boolean;
  asOf: IsoDateTime;
  provider: string;
}

export type ConversionOutcome =
  | { ok: true; value: Dec; detail?: ConversionDetail; rateUsed?: ExchangeRate }
  | { ok: false; issue: Issue };

/** Returns an issue when a valuation is too far from the reference time to be used. */
export function checkFreshness(
  asOf: IsoDateTime,
  ctx: Pick<ValuationContext, 'referenceTime' | 'maxAgeHours'>,
  path: string,
  what: string,
): Issue | undefined {
  const at = parseIsoDateTime(asOf);
  if (!at) {
    return {
      code: 'INVALID_INPUT',
      severity: 'error',
      path,
      message: `${what} has an invalid asOf timestamp.`,
    };
  }
  if (hoursBetween(at, ctx.referenceTime) > ctx.maxAgeHours) {
    return {
      code: 'VALUATION_STALE',
      severity: 'error',
      path,
      message: `${what} (as of ${asOf}) is more than ${ctx.maxAgeHours}h from the valuation reference time.`,
    };
  }
  return undefined;
}

/**
 * Converts an amount into the base currency using a direct or inverse rate.
 * If several rates match, the one closest to the reference time is used.
 */
export function convertToBase(
  amount: MonetaryAmount,
  ctx: ValuationContext,
  path: string,
): ConversionOutcome {
  const value = toDecimal(amount.amount);
  if (amount.currency === ctx.baseCurrency) return { ok: true, value };

  const candidates = ctx.exchangeRates
    .filter(
      (r) =>
        (r.base === amount.currency && r.quote === ctx.baseCurrency) ||
        (r.base === ctx.baseCurrency && r.quote === amount.currency),
    )
    .map((r) => ({ r, at: parseIsoDateTime(r.asOf) }))
    .sort((a, b) => {
      const da = a.at ? hoursBetween(a.at, ctx.referenceTime) : Infinity;
      const db = b.at ? hoursBetween(b.at, ctx.referenceTime) : Infinity;
      return da - db;
    });

  const best = candidates[0]?.r;
  if (!best) {
    return {
      ok: false,
      issue: {
        code: 'EXCHANGE_RATE_MISSING',
        severity: 'error',
        path,
        message: `No exchange rate between ${amount.currency} and ${ctx.baseCurrency}.`,
      },
    };
  }

  const stale = checkFreshness(best.asOf, ctx, path, `Exchange rate ${best.base}/${best.quote}`);
  if (stale) return { ok: false, issue: stale };

  const rate = toDecimal(best.rate);
  if (rate.lte(0)) {
    return {
      ok: false,
      issue: {
        code: 'INVALID_INPUT',
        severity: 'error',
        path,
        message: 'Exchange rate must be positive.',
      },
    };
  }
  const inverted = best.base === ctx.baseCurrency;
  const converted = inverted ? value.div(rate) : value.times(rate);
  return {
    ok: true,
    value: new D(converted),
    rateUsed: best,
    detail: { rate: toPlain(rate), inverted, asOf: best.asOf, provider: best.source.provider },
  };
}

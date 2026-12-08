/**
 * Public type contracts for the Zakath Online calculation engine.
 *
 * Monetary amounts are always decimal strings (e.g. "1250.50"), never JS numbers,
 * so that values survive serialisation without floating-point loss.
 */

/** Plain decimal string: optional leading minus, digits, optional fractional part. No exponents. */
export type DecimalString = string;
/** ISO 4217 alphabetic currency code, e.g. "LKR", "USD". */
export type CurrencyCode = string;
/** Calendar date, `YYYY-MM-DD`. */
export type IsoDate = string;
/** Timestamp with timezone, e.g. `2026-01-15T09:30:00Z`. */
export type IsoDateTime = string;

export interface MonetaryAmount {
  amount: DecimalString;
  currency: CurrencyCode;
}

// ---------------------------------------------------------------------------
// Assets and liabilities
// ---------------------------------------------------------------------------

/**
 * Asset categories recognised by the engine. A category is only a label: how it is
 * treated is decided entirely by the selected methodology.
 */
export const ASSET_CATEGORIES = [
  'cash_and_savings',
  'gold',
  'silver',
  'shares_and_investments',
  'cryptocurrency',
  'business_assets',
  'receivables',
] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

/** Liability categories. Deductibility is decided entirely by the selected methodology. */
export const LIABILITY_CATEGORIES = [
  'debt_due_now',
  'debt_instalment_upcoming',
  'business_payables',
  'unpaid_bills',
  'other',
] as const;
export type LiabilityCategory = (typeof LIABILITY_CATEGORIES)[number];

/** A weight of gold or silver, valued from a supplied `MetalPrice`. */
export interface MetalWeight {
  metal: Metal;
  /**
   * Grams at the reference purity of the price used. No purity adjustment is applied:
   * how purity counts is a methodology question.
   */
  grams: DecimalString;
}

/** A quantity of a security, valued from a supplied `SecurityPrice`. */
export interface SecurityHolding {
  /** Instrument identifier, matched exactly against `SecurityPrice.instrument`. */
  instrument: string;
  /** Number of units held. Fractional units are allowed. */
  quantity: DecimalString;
}

interface AssetEntryBase {
  /** Caller-supplied identifier, unique within a calculation. */
  id: string;
  category: AssetCategory;
  label?: string;
}

/**
 * An asset, given as exactly one of: a market `value`; for gold and silver, a `weight`
 * valued from timestamped `metalPrices`; or, for shares and investments, a `holding`
 * valued from timestamped `securityPrices`.
 */
export type AssetEntry = AssetEntryBase &
  (
    | { value: MonetaryAmount; weight?: never; holding?: never }
    | { weight: MetalWeight; value?: never; holding?: never }
    | { holding: SecurityHolding; value?: never; weight?: never }
  );

export interface LiabilityEntry {
  id: string;
  category: LiabilityCategory;
  label?: string;
  value: MonetaryAmount;
}

// ---------------------------------------------------------------------------
// Valuation data
// ---------------------------------------------------------------------------

export interface ValuationSource {
  /** Provider identifier, e.g. "manual-entry" or an integration id. */
  provider: string;
  /** Optional provider-specific reference (URL, dataset id). */
  reference?: string;
  retrievedAt: IsoDateTime;
}

/** `1 base = rate quote`. */
export interface ExchangeRate {
  base: CurrencyCode;
  quote: CurrencyCode;
  rate: DecimalString;
  asOf: IsoDateTime;
  source: ValuationSource;
}

export type Metal = 'gold' | 'silver';

export interface MetalPrice {
  metal: Metal;
  /** Price of one gram of the reference purity defined by the methodology. */
  pricePerGram: DecimalString;
  currency: CurrencyCode;
  asOf: IsoDateTime;
  source: ValuationSource;
}

/** Structurally compatible with `SecurityPriceQuote` in Zakath-Integrations. */
export interface SecurityPrice {
  /** Exchange-qualified symbol or ISIN. */
  instrument: string;
  /** Price of one unit. */
  price: DecimalString;
  currency: CurrencyCode;
  asOf: IsoDateTime;
  source: ValuationSource;
}

// ---------------------------------------------------------------------------
// Methodology configuration
// ---------------------------------------------------------------------------

export const METHODOLOGY_STATUSES = ['proposed', 'under_review', 'approved', 'deprecated'] as const;
export type MethodologyStatus = (typeof METHODOLOGY_STATUSES)[number];

/** An `unresolved` treatment blocks any calculation that depends on it. */
export interface Unresolved {
  treatment: 'unresolved';
  /** What scholarly decision is outstanding. */
  note: string;
}

export type AssetTreatment =
  | {
      treatment: 'include';
      /** Share of the value that is zakatable, as a decimal in [0, 1]. */
      proportion: DecimalString;
      specRef?: string;
    }
  | { treatment: 'exclude'; specRef?: string }
  | Unresolved;

export type LiabilityTreatment =
  | {
      treatment: 'deduct';
      /** Share of the liability that is deductible, as a decimal in [0, 1]. */
      proportion: DecimalString;
      specRef?: string;
    }
  | { treatment: 'not_deductible'; specRef?: string }
  | Unresolved;

export type NisabRule =
  | {
      basis: 'gold' | 'silver' | 'lower_of_gold_and_silver';
      /** Grams of the reference metal; required for each metal the basis uses. */
      goldGrams?: DecimalString;
      silverGrams?: DecimalString;
      /** Whether wealth equal to the threshold meets nisab (`gte`) or must exceed it (`gt`). */
      comparison: 'gte' | 'gt';
      specRef?: string;
    }
  | { basis: 'unresolved'; note: string };

export type HawlRule =
  /** The user attests whether a full hawl has passed; the engine records but does not compute it. */
  | { mode: 'user_attestation'; specRef?: string }
  /** TODO(hawl): calendar-based tracking (lunar/solar) awaits a reviewed specification. */
  | { mode: 'unresolved'; note: string };

export interface MethodologyConfig {
  /** Stable identifier from Zakath-Methodologies, e.g. "ZO-M-0001". */
  id: string;
  /** Semantic version of this methodology configuration. */
  version: string;
  title: string;
  status: MethodologyStatus;
  /** Link to the specification document in Zakath-Methodologies. */
  specificationRef: string;
  /** Rate applied to net zakatable wealth, as a decimal (configured, never assumed). */
  rate: DecimalString;
  assetTreatment: Record<AssetCategory, AssetTreatment>;
  liabilityTreatment: Record<LiabilityCategory, LiabilityTreatment>;
  nisab: NisabRule;
  hawl: HawlRule;
}

// ---------------------------------------------------------------------------
// Calculation input / options
// ---------------------------------------------------------------------------

export interface HawlDeclaration {
  startDate?: IsoDate;
  /** Under `user_attestation`, whether the user confirms a full hawl has passed. */
  userAttestsComplete?: boolean;
}

export interface CalculationInput {
  assessmentDate: IsoDate;
  baseCurrency: CurrencyCode;
  assets: AssetEntry[];
  liabilities: LiabilityEntry[];
  exchangeRates?: ExchangeRate[];
  metalPrices?: MetalPrice[];
  securityPrices?: SecurityPrice[];
  hawl?: HawlDeclaration;
}

export type RoundingMode = 'half_up' | 'half_even' | 'down' | 'up';

export interface RoundingOptions {
  mode: RoundingMode;
  /** Decimal places for reported amounts; defaults to the base currency's minor units. */
  scale?: number;
}

export interface CalculationOptions {
  rounding?: RoundingOptions;
  /** Maximum distance between a valuation's `asOf` and the reference time. Default 24. */
  maxValuationAgeHours?: number;
  /** Reference time for freshness checks. Default: assessment date at 12:00 UTC. */
  valuationReferenceTime?: IsoDateTime;
  /** Override minor units for currencies not in the built-in table. */
  currencyMinorUnits?: Record<CurrencyCode, number>;
}

// ---------------------------------------------------------------------------
// Calculation result
// ---------------------------------------------------------------------------

export type IssueCode =
  | 'INVALID_INPUT'
  | 'METHODOLOGY_NOT_SELECTED'
  | 'METHODOLOGY_INVALID'
  | 'METHODOLOGY_DEPRECATED'
  | 'METHODOLOGY_NOT_APPROVED'
  | 'CATEGORY_TREATMENT_UNRESOLVED'
  | 'NISAB_UNRESOLVED'
  | 'HAWL_UNRESOLVED'
  | 'HAWL_NOT_DECLARED'
  | 'EXCHANGE_RATE_MISSING'
  | 'VALUATION_STALE'
  | 'METAL_PRICE_MISSING'
  | 'SECURITY_PRICE_MISSING'
  | 'CURRENCY_MINOR_UNITS_UNKNOWN';

export interface Issue {
  code: IssueCode;
  severity: 'error' | 'warning';
  message: string;
  /** Dotted path to the offending input, where applicable. */
  path?: string;
}

export type CalculationStatus =
  /** Zakat due was computed. */
  | 'computed'
  /** Net zakatable wealth is below the nisab threshold. */
  | 'below_nisab'
  /** The user indicated a full hawl has not yet passed. */
  | 'hawl_not_complete'
  /** One or more errors prevented a result. See `issues`. */
  | 'blocked';

export interface BreakdownLine {
  kind: 'asset' | 'liability';
  refId: string;
  category: AssetCategory | LiabilityCategory;
  label?: string;
  /**
   * The entry's monetary value. For weight- and quantity-based entries this is the weight
   * or quantity valued at the supplied price, in the price's currency; it is absent if no
   * usable price was supplied.
   */
  original?: MonetaryAmount;
  /** The weight supplied, for weight-based entries. */
  weight?: MetalWeight;
  /** The metal price used to value a weight-based entry. */
  metalValuation?: {
    pricePerGram: DecimalString;
    currency: CurrencyCode;
    asOf: IsoDateTime;
    provider: string;
  };
  /** The holding supplied, for quantity-based entries. */
  holding?: SecurityHolding;
  /** The security price used to value a quantity-based entry. */
  securityValuation?: {
    price: DecimalString;
    currency: CurrencyCode;
    asOf: IsoDateTime;
    provider: string;
  };
  /** Value in the base currency at full precision, if conversion succeeded. */
  converted?: DecimalString;
  conversion?: { rate: DecimalString; inverted: boolean; asOf: IsoDateTime; provider: string };
  /** Treatment applied by the methodology, if one was applied. */
  treatment?: string;
  proportion?: DecimalString;
  /** Amount contributed to (assets) or deducted from (liabilities) the zakatable base. */
  contribution?: DecimalString;
}

export interface CalculationTotals {
  grossAssets?: DecimalString;
  includedAssets?: DecimalString;
  deductions?: DecimalString;
  netZakatable?: DecimalString;
  nisabThreshold?: DecimalString;
  zakatDue?: DecimalString;
}

export interface CalculationResult {
  status: CalculationStatus;
  /**
   * True only when the methodology has status `approved`. Results from any other
   * methodology must not be presented as religiously authoritative.
   */
  authoritative: boolean;
  engineVersion: string;
  resultSchemaVersion: number;
  methodology: Pick<MethodologyConfig, 'id' | 'version' | 'status'> | null;
  assessmentDate: IsoDate;
  baseCurrency: CurrencyCode;
  rounding: Required<RoundingOptions> | null;
  /** All totals are rounded with `rounding`; breakdown lines keep full precision. */
  totals: CalculationTotals;
  breakdown: BreakdownLine[];
  issues: Issue[];
  /** Every valuation the calculation relied on, for reproducibility. */
  valuationsUsed: {
    exchangeRates: ExchangeRate[];
    metalPrices: MetalPrice[];
    securityPrices: SecurityPrice[];
  };
}

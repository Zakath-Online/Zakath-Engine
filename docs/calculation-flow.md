# Calculation flow

This is the mechanical specification `calculateZakat(input, methodology, options)` implements. It contains no religious rulings: every step that depends on one reads it from the methodology.

```mermaid
flowchart TD
  A[Validate input] -->|errors| X[blocked]
  A --> B[Resolve rounding]
  B --> C[Check methodology: present, valid, not deprecated]
  C --> D[Convert each asset and liability to base currency]
  D --> E[Apply asset treatment and liability treatment]
  E --> F[Compute nisab threshold]
  F --> G[Evaluate hawl]
  G --> H{Any error?}
  H -->|yes| X
  H -->|no| I{Hawl complete?}
  I -->|no| HN[hawl_not_complete]
  I -->|yes| J{Net meets nisab?}
  J -->|no| BN[below_nisab, zakatDue 0]
  J -->|yes| K[zakatDue = net × rate, rounded]
```

## Steps

1. **Input validation.** Dates must be `YYYY-MM-DD`, currencies ISO 4217 codes, amounts non-negative decimal strings, and entry ids unique. Each asset has exactly one of `value`, `weight` or `holding`; a weight's metal must match its `gold` or `silver` category, and a holding must use `shares_and_investments`. Every problem is reported at once. Invalid input stops here.
2. **Rounding.** `mode` defaults to `half_up`. `scale` defaults to the base currency's minor units; an unknown currency without an explicit scale is an error.
3. **Methodology.** A missing methodology is an error (`METHODOLOGY_NOT_SELECTED`). Structural problems are errors. `deprecated` is an error. Any status other than `approved` adds the warning `METHODOLOGY_NOT_APPROVED`.
4. **Valuation and conversion.** A `weight` entry is valued as grams × the supplied metal price per gram (freshness-checked, no purity adjustment), then converted like any amount. A `holding` is valued the same way: quantity × the supplied unit price for its exact instrument identifier. An amount in the base currency passes through. Otherwise the engine uses the direct or inverse rate closest to the reference time. Rates further than `maxValuationAgeHours` (default 24) from the reference time (default: assessment date, 12:00 UTC) are rejected as stale. Conversion still runs when there is no usable methodology, so UIs can show converted values.
5. **Treatment.** Each entry's contribution is `converted × proportion` for `include` or `deduct`, and `0` for `exclude` or `not_deductible`. An `unresolved` treatment is an error, but only if an entry actually uses that category.
6. **Nisab.** Threshold = configured grams × metal price per gram, converted to the base currency. For `lower_of_gold_and_silver` the lower value is used. Metal prices are freshness-checked.
7. **Hawl.** Under `user_attestation`, the user's declaration decides. If it's missing, that's an error.
8. **Result.** `netZakatable = includedAssets − deductions`. The comparison against nisab uses the methodology's `gte` or `gt`. `zakatDue = netZakatable × rate`, rounded.

## Totals

| Field                                          | Present when                                 |
| ---------------------------------------------- | -------------------------------------------- |
| `grossAssets`                                  | Every asset converted                        |
| `includedAssets`, `deductions`, `netZakatable` | A usable methodology and every entry treated |
| `nisabThreshold`                               | Nisab computed                               |
| `zakatDue`                                     | Status `computed` (or `0` for `below_nisab`) |

## Open questions (awaiting scholarly review)

These are deliberately **not** implemented. Each one needs a specification in Zakath-Methodologies:

- How hawl is counted (lunar or solar year), and what happens when wealth falls below nisab mid-year.
- Valuation basis for business inventory (cost, market or sale value).
- Treatment of doubtful or long-term receivables.
- Treatment of shares: trading versus long-term holdings, and company-level look-through.
- Treatment of cryptocurrency and other digital assets.
- Which debts are deductible, and how much (e.g. long-term instalment debt).

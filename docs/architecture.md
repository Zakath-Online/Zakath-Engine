# Engine architecture

## Goals

1. **Separation of mechanics from rulings.** The engine implements arithmetic, valuation and bookkeeping. Every ruling-dependent choice lives in a `MethodologyConfig`.
2. **Determinism.** No clocks, randomness, network or locale-dependent formatting inside a calculation. The only time-related input is the caller-supplied assessment date or `valuationReferenceTime`.
3. **Fail closed.** If a value needed for a correct answer is missing, unresolved or stale, the result is `blocked` with structured issues. The engine never substitutes a default.
4. **Portability.** No framework, DOM or Node-only APIs in `src/`. It runs in Node, browsers and edge runtimes.

## Module map

```mermaid
flowchart TD
  index[index.ts public API] --> calculator
  calculator --> validate[calculator/validate-input]
  calculator --> methodologies[methodologies/validate]
  calculator --> valuations
  calculator --> assets
  calculator --> liabilities
  calculator --> nisab
  calculator --> hawl
  nisab --> valuations
  breakdown -.consumes result.-> index
  assets & liabilities & nisab & valuations --> utils[utils/decimal]
```

| Module                  | Responsibility                                  | Knows about rulings?                            |
| ----------------------- | ----------------------------------------------- | ----------------------------------------------- |
| `types`                 | Public contracts                                | Declares the shape of rules, never their values |
| `utils`                 | Decimal arithmetic, ISO 4217 minor units, dates | No                                              |
| `valuations`            | Currency conversion, staleness                  | No                                              |
| `assets`, `liabilities` | Apply the configured treatment                  | Applies only what the config says               |
| `nisab`                 | Threshold = configured grams × supplied price   | Weights come from the config                    |
| `hawl`                  | Records the user's attestation                  | Calendar logic is a TODO pending review         |
| `methodologies`         | Structural validation, registry (empty)         | No                                              |
| `calculator`            | Orchestration and result assembly               | No                                              |
| `breakdown`             | Category summaries for UIs                      | No                                              |

## Monetary representation

- All amounts cross the API as **decimal strings** (`"1250.50"`), validated by `^-?\d+(\.\d+)?$`. Exponents, `NaN`, thousands separators and JS numbers are rejected.
- Internally, values are `decimal.js` instances from an isolated constructor (`precision: 40`, `ROUND_HALF_EVEN` for intermediate operations).
- Rounding happens **once**, on reported totals, using `CalculationOptions.rounding` (default `half_up`; scale defaults to the base currency's ISO 4217 minor units). Unknown currencies require an explicit scale.

## Versioning

- `ENGINE_VERSION` changes whenever a calculation result could change.
- `RESULT_SCHEMA_VERSION` changes when the shape of `CalculationResult` breaks.
- Methodologies carry their own semantic `version`. A result records all three, so any stored calculation can be reproduced exactly.

## Extension points

- **New asset category:** add it to `ASSET_CATEGORIES`. Every methodology then has to declare a treatment for it, and validation enforces that.
- **Quantity-based assets:** planned as an additional `AssetEntry` variant valued via `MetalPrice` or a future `SecurityPrice`.
- **Hawl calendars:** a new `HawlRule` mode, added only after a reviewed specification exists.

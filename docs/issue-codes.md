# Issue codes

Every `CalculationResult` carries an `issues` array. Each issue has a stable `code`, a `severity`, a human-readable `message` and, where it applies, a dotted `path` to the input or methodology field concerned.

Any issue with severity `error` makes the result `blocked`. A `warning` never blocks. Interfaces should switch on `code` and use `path` to point at the field; `message` is for developers and may change between versions.

| Code                            | Severity | Raised when                                                                                                                  | `path` points to                                                       |
| ------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `INVALID_INPUT`                 | error    | Input fails structural validation, for example a malformed date, amount or currency, a duplicate id, or a non-positive rate. | The offending field, such as `assets.0.value.amount`                   |
| `METHODOLOGY_NOT_SELECTED`      | error    | No methodology was passed. The engine never assumes a default.                                                               | None                                                                   |
| `METHODOLOGY_INVALID`           | error    | The methodology config is structurally invalid, or its nisab basis needs a weight it does not define.                        | The methodology field, such as `methodology.nisab.goldGrams`           |
| `METHODOLOGY_DEPRECATED`        | error    | The methodology has status `deprecated`.                                                                                     | `methodology.status`                                                   |
| `METHODOLOGY_NOT_APPROVED`      | warning  | The methodology is not `approved`. The result can still be computed but is not authoritative.                                | `methodology.status`                                                   |
| `CATEGORY_TREATMENT_UNRESOLVED` | error    | An entry uses an asset or liability category whose treatment the methodology leaves `unresolved`.                            | The entry's category, such as `assets.2.category`                      |
| `NISAB_UNRESOLVED`              | error    | The methodology leaves the nisab basis `unresolved`.                                                                         | `methodology.nisab`                                                    |
| `HAWL_UNRESOLVED`               | error    | The methodology leaves the hawl rule `unresolved`.                                                                           | `methodology.hawl`                                                     |
| `HAWL_NOT_DECLARED`             | error    | The methodology needs the user to state whether a full hawl has passed, and `hawl.userAttestsComplete` is missing.           | `hawl.userAttestsComplete`                                             |
| `EXCHANGE_RATE_MISSING`         | error    | An amount or price is in another currency and no direct or inverse rate to the base currency was supplied.                   | The amount being converted                                             |
| `VALUATION_STALE`               | error    | A rate or price is further than `maxValuationAgeHours` (default 24) from the reference time.                                 | The amount or price concerned                                          |
| `METAL_PRICE_MISSING`           | error    | Nisab or a weight-based entry needs a gold or silver price that was not supplied.                                            | The weight, such as `assets.1.weight`, or `metalPrices.gold` for nisab |
| `SECURITY_PRICE_MISSING`        | error    | A holding's instrument has no supplied price. Instruments match exactly.                                                     | The holding, such as `assets.1.holding`                                |
| `CURRENCY_MINOR_UNITS_UNKNOWN`  | error    | The base currency's minor units are unknown and no `rounding.scale` or `currencyMinorUnits` was passed.                      | `baseCurrency`                                                         |

## Order and completeness

Input validation reports every structural problem at once, then stops. Later stages also collect every problem they find rather than stopping at the first, so a single result can list, for example, a missing exchange rate and an unresolved category together.

## Stability

Codes are part of the public API. Do not rename or remove a code without treating it as a breaking change to the public API, and record any new code in the changelog. See also the versioning rules in [architecture.md](architecture.md#versioning).

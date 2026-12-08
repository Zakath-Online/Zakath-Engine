# zakath-engine

A deterministic, methodology-driven Zakat calculation engine written in TypeScript. It is part of [Zakath Online](https://github.com/Zakath-Online).

> **Status: development preview (v0.1.0).** The engine's mechanics are implemented and tested. **No methodology has completed scholarly review yet**, so the engine ships with no registered methodology and every result it produces has `authoritative: false`. Do not use it to make religious decisions.

## Purpose

`zakath-engine` turns a user's declared wealth, liabilities and valuation data into a reproducible Zakat calculation. It has no religious rules of its own: every ruling-dependent parameter comes from an explicit **methodology configuration** that is specified and reviewed in [zakath-methodologies](https://github.com/Zakath-Online/zakath-methodologies). That includes the rate, how each asset category is treated, whether each liability is deductible, the nisab basis and how hawl is handled.

The engine is framework-independent and has one runtime dependency, [`decimal.js`](https://github.com/MikeMcl/decimal.js). It can be used by the Zakath Online website, a future API, or any third party.

## Design guarantees

| Guarantee              | How                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No assumed methodology | `calculateZakat(input, null)` returns `blocked`. There is no default.                                                                                                            |
| No silent gaps         | An unresolved treatment, missing or stale valuation, or undeclared hawl produces `blocked` with structured `issues` instead of a guess.                                          |
| Decimal-safe money     | Amounts are decimal strings in and out. Arithmetic uses `decimal.js` at 40 significant digits. `parseFloat` is lint-banned.                                                      |
| Explicit rounding      | Rounding mode and scale are reported in every result. Only totals are rounded; breakdown lines keep full precision.                                                              |
| Reproducible           | Results record the engine version, result schema version, methodology id and version, and every exchange rate and metal price used. The same inputs always give the same output. |
| Honest status          | `authoritative` is `true` only when the methodology's status is `approved`.                                                                                                      |

## Feature status

| Capability                                                                                                 | Status                    |
| ---------------------------------------------------------------------------------------------------------- | ------------------------- |
| Monetary entries in any ISO 4217 currency, converted with timestamped rates                                | Implemented               |
| Freshness checks on exchange rates and metal prices                                                        | Implemented               |
| Per-category asset treatment (`include` with proportion, `exclude`, `unresolved`)                          | Implemented               |
| Per-category liability treatment (`deduct` with proportion, `not_deductible`, `unresolved`)                | Implemented               |
| Nisab threshold from methodology-supplied gold and/or silver weights                                       | Implemented               |
| Hawl by user attestation                                                                                   | Implemented               |
| Detailed breakdown and category summaries                                                                  | Implemented               |
| Structural validation of methodology configs                                                               | Implemented               |
| Weight- and quantity-based valuation (grams of gold, units of shares)                                      | Planned                   |
| Calendar-based hawl tracking (lunar or solar)                                                              | Awaiting scholarly review |
| Category-specific rules (e.g. business inventory valuation, receivable collectability, share look-through) | Awaiting scholarly review |
| Any registered methodology                                                                                 | Awaiting scholarly review |

## Technology stack

TypeScript 6 (strict, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), Node.js ≥ 22.12, pnpm, Vitest, ESLint (typescript-eslint, strict type-checked), Prettier, decimal.js.

## Repository structure

```text
src/
  calculator/     calculateZakat orchestration and input validation
  assets/         applies the methodology's asset treatment
  liabilities/    applies the methodology's deductibility rules
  nisab/          nisab threshold from metal weights and prices
  hawl/           hawl evaluation (user attestation only)
  methodologies/  methodology validation and the (empty) registry
  valuations/     currency conversion and freshness checks
  breakdown/      category summaries for presentation layers
  types/          public type contracts
  utils/          decimal, currency and date helpers
tests/
  unit/ integration/ methodology/ fixtures/
examples/         runnable usage example
docs/             architecture, calculation flow, methodology model
```

## Prerequisites

- Node.js 22.12 or newer (developed on Node 26)
- pnpm 12 (`npm install -g pnpm`)

## Local setup

```powershell
gh repo clone Zakath-Online/zakath-engine
cd zakath-engine
pnpm install   # also builds dist/ via the prepare script
```

## Development commands

| Command                             | Purpose                                        |
| ----------------------------------- | ---------------------------------------------- |
| `pnpm build`                        | Compile to `dist/` with type declarations      |
| `pnpm typecheck`                    | Type-check sources and tests                   |
| `pnpm lint`                         | ESLint                                         |
| `pnpm format` / `pnpm format:check` | Prettier                                       |
| `pnpm test` / `pnpm test:watch`     | Vitest                                         |
| `pnpm example`                      | Build and run `examples/basic-calculation.mjs` |
| `pnpm check`                        | Everything CI runs                             |

## Usage

```ts
import { calculateZakat } from '@zakath-online/engine';

const result = calculateZakat(input, methodology, { rounding: { mode: 'half_up' } });
if (result.status === 'blocked') console.log(result.issues);
```

See [examples/basic-calculation.mjs](examples/basic-calculation.mjs), [docs/calculation-flow.md](docs/calculation-flow.md) and [docs/methodology-model.md](docs/methodology-model.md). The package is not yet published to npm; the release process is tracked in [zakath-docs](https://github.com/Zakath-Online/zakath-docs).

## Testing

Tests use a **synthetic fixture methodology** with deliberately arbitrary values (rate `0.1`, nisab `100 g`). It exists to exercise mechanics and is not a statement about Zakat law. Every new behaviour needs tests; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [organisation contribution guide](https://github.com/Zakath-Online/.github/blob/main/CONTRIBUTING.md). Changes that affect religious treatment start as a proposal in [zakath-methodologies](https://github.com/Zakath-Online/zakath-methodologies), not as code.

## Licence

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE).

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Related repositories

- [zakath-methodologies](https://github.com/Zakath-Online/zakath-methodologies): scholarly basis and methodology specifications
- [zakath-web](https://github.com/Zakath-Online/zakath-web): website and calculator UI
- [zakath-integrations](https://github.com/Zakath-Online/zakath-integrations): price and exchange-rate providers
- [zakath-docs](https://github.com/Zakath-Online/zakath-docs): ecosystem documentation
- [.github](https://github.com/Zakath-Online/.github): organisation policies and templates

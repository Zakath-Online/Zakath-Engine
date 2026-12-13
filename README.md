<div align="center">

<a href="https://docs.zakath.online/engine"><img src=".github/assets/banner.png" alt="Zakath-Engine, the calculation engine" width="100%"></a>

<h1>Zakath-Engine</h1>

<p><strong>A deterministic, methodology-driven Zakat calculation engine in TypeScript.</strong></p>

<p>
  <a href="https://github.com/Zakath-Online/Zakath-Engine/actions/workflows/ci.yml"><img src="https://github.com/Zakath-Online/Zakath-Engine/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/Zakath-Online/Zakath-Engine/actions/workflows/codeql.yml"><img src="https://github.com/Zakath-Online/Zakath-Engine/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/Zakath-Online/Zakath-Engine"><img src="https://api.scorecard.dev/projects/github.com/Zakath-Online/Zakath-Engine/badge" alt="OpenSSF Scorecard"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-Apache--2.0-0f5132" alt="Licence: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/version-0.1.0-0b3d2e" alt="Version 0.1.0">
  <img src="https://img.shields.io/badge/TypeScript-strict-0b3d2e?logo=typescript&logoColor=white" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/runtime%20deps-1-0b3d2e" alt="One runtime dependency">
  <img src="https://img.shields.io/badge/methodology-awaiting%20review-c9a227" alt="Methodology awaiting review">
</p>

<p>
  <a href="https://docs.zakath.online/engine"><strong>Documentation</strong></a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="docs/calculation-flow.md">Calculation flow</a> ·
  <a href="docs/methodology-model.md">Methodology model</a> ·
  <a href="docs/issue-codes.md">Issue codes</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="https://github.com/Zakath-Online/.github/discussions">Discussions</a>
</p>

</div>

---

> [!IMPORTANT]
> **Development preview (v0.1.0).** The engine's mechanics are implemented and tested. **No methodology has completed scholarly review yet**, so the engine ships with no registered methodology and every result it produces has `authoritative: false`. Do not use it to make religious decisions.

## Purpose

`Zakath-Engine` turns a user's declared wealth, liabilities and valuation data into a reproducible Zakat calculation. It has no religious rules of its own: every ruling-dependent parameter comes from an explicit **methodology configuration** that is specified and reviewed in [Zakath-Methodologies](https://github.com/Zakath-Online/Zakath-Methodologies). That includes the rate, how each asset category is treated, whether each liability is deductible, the nisab basis and how hawl is handled.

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
| Weight-based gold and silver entries valued from timestamped metal prices                                  | Implemented               |
| Quantity-based security holdings valued from timestamped unit prices                                       | Implemented               |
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
  valuations/     conversion, freshness, metal and security valuation
  breakdown/      category summaries for presentation layers
  types/          public type contracts
  utils/          decimal, currency and date helpers
tests/
  unit/ integration/ methodology/ fixtures/
examples/         runnable usage example
docs/             architecture, calculation flow, methodology model, issue codes
```

## Prerequisites

- Node.js 22.12 or newer (developed on Node 26)
- pnpm 12 (`npm install -g pnpm`)

## Local setup

```powershell
git clone https://github.com/Zakath-Online/Zakath-Engine.git
cd Zakath-Engine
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
| `pnpm examples`                     | Build and run every example scenario           |
| `pnpm check`                        | Everything CI runs                             |

## Usage

```ts
import { calculateZakat } from '@zakath-online/engine';

const result = calculateZakat(input, methodology, { rounding: { mode: 'half_up' } });
if (result.status === 'blocked') console.log(result.issues); // see docs/issue-codes.md
```

See the [runnable examples](examples/README.md) (`pnpm examples`), [docs/calculation-flow.md](docs/calculation-flow.md), [docs/methodology-model.md](docs/methodology-model.md) and [docs/issue-codes.md](docs/issue-codes.md). The package is not yet on npm. Publishing is automated on each GitHub release ([`publish.yml`](.github/workflows/publish.yml)); the release process is in [Zakath-Docs](https://github.com/Zakath-Online/Zakath-Docs/blob/main/contributing/releases.md).

## Testing

Tests use a **synthetic fixture methodology** with deliberately arbitrary values (rate `0.1`, nisab `100 g`). It exists to exercise mechanics and is not a statement about Zakat law. Every new behaviour needs tests; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [organisation contribution guide](https://github.com/Zakath-Online/.github/blob/main/CONTRIBUTING.md). Changes that affect religious treatment start as a proposal in [Zakath-Methodologies](https://github.com/Zakath-Online/Zakath-Methodologies), not as code.

## Licence

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE).

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## The Zakath Online ecosystem

| Repository                                                                    | Role                                                                        |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Zakath-Engine**                                                             | This calculation engine                                                     |
| [Zakath-Methodologies](https://github.com/Zakath-Online/Zakath-Methodologies) | Scholarly basis and methodology specifications                              |
| [Zakath-Web](https://github.com/Zakath-Online/Zakath-Web)                     | Website and calculator at [zakath.online](https://zakath.online)            |
| [Zakath-Integrations](https://github.com/Zakath-Online/Zakath-Integrations)   | Metal price and exchange-rate providers                                     |
| [Zakath-Docs](https://github.com/Zakath-Online/Zakath-Docs)                   | Ecosystem documentation at [docs.zakath.online](https://docs.zakath.online) |
| [.github](https://github.com/Zakath-Online/.github)                           | Organisation policies and templates                                         |

<div align="center"><sub>Built in the open by Zakath Online contributors.</sub></div>

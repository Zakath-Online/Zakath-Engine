# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Publishing workflow: a published GitHub release whose tag matches `package.json` runs `pnpm check` and publishes the package to npm with provenance. The package is no longer marked private.
- Reference of every issue code, its severity and the path it points to, in `docs/issue-codes.md`.
- Gold and silver assets can be entered by `weight` (grams), valued from the supplied `metalPrices` with the usual freshness checks. The breakdown records the weight and the price used.
- Shares and investments can be entered as a `holding` (instrument and quantity), valued from the supplied `securityPrices` with the same freshness and conversion rules. `SecurityPrice` is structurally compatible with `SecurityPriceQuote` in Zakath-Integrations, and prices used are listed in `valuationsUsed.securityPrices`. How shares are treated remains a methodology question.
- Example scenarios for `below_nisab`, `hawl_not_complete` and two kinds of `blocked` result, with a shared illustrative methodology and a `pnpm examples` script.

### Fixed

- Exchange rates used to convert metal prices are now listed in `valuationsUsed`.

## [0.1.0] - 2026-12-09

### Added

- `calculateZakat` with fail-closed methodology configuration, nisab, hawl attestation and line-by-line breakdown.
- Decimal-safe currency conversion with freshness checks on exchange rates and metal prices.
- Structural validation of methodology configurations; empty methodology registry.
- Unit, integration and methodology tests with a synthetic fixture.
- CI, CodeQL, OpenSSF Scorecard, dependency review and Dependabot.

[Unreleased]: https://github.com/Zakath-Online/Zakath-Engine/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Zakath-Online/Zakath-Engine/releases/tag/v0.1.0

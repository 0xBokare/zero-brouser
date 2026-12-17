# Contributing to 0xOwl

Contributions should be small, source-grounded and compatible with the first-alpha feature freeze. Read [development setup](docs/developer-guide/development-setup.md), [architecture](docs/developer-guide/architecture.md), [source map](docs/developer-guide/source-code-map.md) and [security policy](SECURITY.md).

## Workflow

1. Open a focused issue for a reproducible bug or documentation gap; avoid posting vulnerability details publicly.
2. Branch from the maintainer-agreed reviewed base using a descriptive name such as docs/topic or fix/topic. Preserve stacked PR history.
3. Keep CommonJS main/core and typed renderer conventions; follow existing bounded schemas and scope checks. No unrelated feature expansion.
4. Use synthetic fixtures and disposable profiles. Never commit secrets, personal data, installed dependencies, generated bundles or private diagnostics.
5. Run npm ci, typecheck, lint, node tests and applicable native/package checks. Documentation: node scripts/docs-check.cjs. Record exact revision and actual results.
6. Open a focused draft PR with motivation, tests, security/compatibility impact, limitations and links. Do not bypass required review or CI.

Security-sensitive changes need controlled reproduction, threat analysis, regression and scope review. Never disable sandbox, certificate validation or authorization to make tests pass. Lockfile updates must be reviewed; no npm audit fix --force. Documentation claims need source/evidence and historical reports stay unchanged. Use genuine sanitized screenshots only. Maintainer separately authorizes merging, signing and publication.

[Code of conduct](CODE_OF_CONDUCT.md) · [Reporting](SECURITY.md) · [Current acceptance](docs/release/release-readiness.md).

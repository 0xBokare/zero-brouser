# Security policy

0xOwl 0.0.1 is an experimental internal Linux x64 candidate, not a supported public release. No independent security certification or bug bounty is claimed. Security fixes are developed on the reviewed candidate branch; older historical builds are not maintained security releases.

## Reporting

Report suspected vulnerabilities privately to maintainer [0xBokare](https://github.com/0xBokare). GitHub private vulnerability reporting could not be verified as enabled. The maintainer must configure and verify a private reporting channel before public alpha; do not post exploit details, credentials, private logs or real account data in public issues. If no verified private channel is available, request a private contact route through the maintainer profile without sharing sensitive details. No fabricated email or response SLA.

Include version, exact commit and artifact digest if known, OS/architecture, affected component, controlled local reproduction, expected/actual behavior, impact and sanitized evidence. Avoid testing other users or systems without authorization. Coordinate disclosure with the maintainer; do not publish secrets or exploit data.

## Boundaries

Remote guest WebContentsView has Chromium sandbox, context isolation, web security and no privileged preload/Node integration. Local trusted IPC validates exact sender/main frame, schema, role and document scope. Native interactions and file operations use explicit review; declarative workflows and extensions have bounded capability-scoped execution. Production website permission grants are notifications only under narrow scope; camera/mic/geolocation explicitly deferred, display capture and independent hardware selection denied. No executable JS or arbitrary extension runtime.

Residual risks: native input races, untrusted page text, plaintext local profile, incomplete component/advisory review, irreversible dispatched actions, driver/platform differences. Private browsing is not anonymity. Do not use real sensitive accounts in experimental builds. Full/prod npm audit zero at a verified revision is not native vulnerability assurance.

[Threat model](docs/security/threat-model.md) · [Permissions](docs/security/permissions.md) · [Trust boundaries](docs/security/trust-boundaries.md) · [Internal review](docs/security-review-phase-10.3.md) · [Release gates](docs/release/release-readiness.md).

Historical security policy: [exact prior revision](https://github.com/0xBokare/zero-brouser/blob/f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9/SECURITY.md).

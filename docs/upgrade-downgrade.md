# Upgrade and downgrade

Current version 0.0.1; proposed 0.1.0-alpha.1 not released. Before changing builds, exit all Zero processes, locate the actual userData path for the installation, and copy the whole profile to a separate directory with restrictive permissions. Keep original files unchanged. Never share the profile in a bug report.

Manifest v1 is frozen to exact 0.0.1. V2 supports reviewed exact stable/prerelease declarations and bounded stable intervals; stable intervals do not imply prerelease compatibility. An incompatible package remains stored but disabled and quarantined. A replacement requires fresh digest/permission review and starts disabled. Enable separately. No local definitions are silently rewritten. Phase 6 array migration retains a byte-exact .phase6.bak; malformed UTF-8 and conflicting backups fail closed. Do not delete a backup to make an error disappear.

Simulated alpha tests exercise all six bundles with stable IDs, bumped package versions and identical capabilities; local legacy remains quarantined; downgrade to the old catalog quarantines alpha definitions. Actual version and catalog remain unchanged until approved. Phase 6 rejects migrated unknown storage; use a copy of the original compatible profile for older software. Do not overwrite the current profile or restore only one file while the app is running.

Workflow and script draft files and settings should be backed up independently; scripts remain non-executable. Full physical upgrade and downgrade acceptance remains a maintainer gate.

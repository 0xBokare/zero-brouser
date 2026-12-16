# Release plan

Version 0.0.1 remains an internal candidate. Complete Phase 9 source, naming, compatibility, clipboard, UX, tests and revision-bound CI; retrieve actual artifact, validate SHA-256, inventory, SBOM and screenshots. Phase 10: physical non-root Kali/FUSE, X11/Wayland, upgrade/rollback, performance, extended stability, accessibility and independent security review; explicitly authorized sequential stacked integration with fresh CI. Phase 11: proposed 0.1.0-alpha.1 only after release approval; authorized signing/attestation, release notes and limitations, issue/security reporting.

## Repository rename checklist (maintainer approval required)

- Verify proposed repository name availability and name conflict review; confirm open stacked PR refs and branch protection; record original remote and evidence URLs.
- Only after explicit authorization change GitHub repository settings to 0xOwl; do not delete or rewrite branches.
- Update local remotes, README/current documentation links, Actions references, package repository metadata and external integrations.
- Verify old clone redirects, pull requests, workflow triggers, release and artifact links; keep historical evidence unchanged.
- Communicate rename and test fresh clones; no release or tag as part of rename.

No repository rename has been performed.

## Phase 10 release preparation
Keep 0.0.1. Use the dedicated internal release-candidate workflow against the exact approved SHA, retrieve and verify SHA256SUMS, release manifest, runtime inventory and SPDX SBOM. Workflow intentionally blocks publication. npm audits do not cover all native dependencies; complete native-component inventory, upstream advisories and independent review. Establish approved signing/attestation identity and provenance only with explicit authorization. Review release notes, installation/uninstallation, limitations, security reporting and physical acceptance. Sequentially integrate PRs #4–#10 only with authorization and fresh CI per actual merge. See integration-plan.md for rename checklist. Proposed Phase 11 alpha remains gated; no tag or release now.

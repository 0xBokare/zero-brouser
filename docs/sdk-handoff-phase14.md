# Phase 14 SDK implementation handoff

Browser repository owns the only authoritative v1 protocol. SDK repository https://github.com/0xBokare/0xOwl-SDK was empty when inspected and has not been initialized or changed. Version remains 0.0.1, protocol 1 experimental, Linux x64. Do not publish or claim production compatibility before the SDK qualification phase.

## Exact contract handoff

From an exact clean browser checkout with locked dependencies installed:

```sh
node scripts/protocol-schema.cjs > protocol-v1-schema.json
node scripts/protocol-schema.cjs --manifest > protocol-v1-manifest.json
sha256sum protocol-v1-schema.json
```

The manifest contains browser commit, schema SHA-256, platform, method registry (including session.connect), event registry and error identifiers. It is generated at checkout rather than committing a self-referential Git hash. CI checks deterministic schema bytes and preserves both files and [synthetic conformance examples](../protocol/conformance-examples.json) in native evidence. Source authority is [schemas.cjs](../src/core/protocol/schemas.cjs) and [contracts.cjs](../src/core/protocol/contracts.cjs); do not manually duplicate definitions across repositories. JSON Schema cannot fully express runtime uniqueness of requested capabilities, per-session request-ID uniqueness, required result-property refinement, authorization, live scope checks, deadlines or byte/rate limits. Test those rules in addition to schema validation.

Read [wire specification](../protocol/specification.md), [method matrix](../protocol/method-matrix.md), [event registry](../protocol/event-registry.md), [authentication](automation-authentication.md), [permissions](automation-permissions.md), [errors](automation-errors.md), [threat model](automation-threat-model.md) and [acceptance](phase13-acceptance.md).

## Recommended implementation order (Phase 14, not implemented here)

1. Establish shared generated-contract acquisition tied to a qualified browser revision and digest; check generated schema for drift in SDK CI. Python and JS/TS consume the same registry.
2. Implement AF_UNIX framing with strict UTF-8/LF, bounded frames and buffers, handshake and explicit token handoff. Default metadata capability; no auto-discovery of local secrets, no environment or argv token injection. User reviews pairing in trusted browser chrome. Labels are not verified process identity.
3. Implement correlation, absolute deadlines, structured error classes, sequence validation, event subscription and clean close. One browser operation per target and client; control messages may be concurrent for cancellation. Use remaining quota and session expiry; no automatic reconnect, silent retry of writes or silent stale-reference refresh.
4. Expose typed wrappers for metadata, discovery, reviewed actions, waits and extraction. Preserve exact result unions. Page URL exposes origin only. Cached find can return multiple or zero; distinguish stale reference and unavailable target. No CSS/XPath, iframe, eval or remote shell shortcuts.
5. Implement Python and JS/TS conformance against synthetic wire fixtures, malformed-peer tests and the actual browser running the controlled local fixture. Reference clients are [Python](../tests/reference-clients/python.py) and [Node](../tests/reference-clients/node.cjs). They are internal qualification tools, not packages. Python is synchronous; SDK async cancellation needs a deliberate receive/correlation architecture. Node uses shared Zod result/event contracts.
6. Document limitations and public API choices; prepare install/build/test docs and license/security files in SDK repository only when separately authorized. Keep SDK publication and browser release separate.

Suggested repository layout: packages/python, packages/javascript, protocol/generated, tests, examples, docs, README, LICENSE, SECURITY, CONTRIBUTING. No package availability claim. Physical Kali 8GB, independent security/accessibility, legal/naming/license/provenance, repository integration and release authorization remain external gates. Exact qualified checkpoint evidence belongs in browser acceptance and PR #18.

## Phase 14.1 follow-up

This is the historical Phase 14 handoff. Bowl SDK now exists in the separate repository; the rebrand keeps the v1 wire contract unchanged and pins the exact rebranded revision after regeneration.

# SDK boundary and roadmap

Official repository: [0xOwl-SDK](https://github.com/0xBokare/0xOwl-SDK). Inspected empty at Phase 12 start; no commits, branches, packages or usable APIs were found. This repository is not changed by Phase 12.

Browser owns engine, browser tab/document lifecycle, element references, permission gateway and execution. The SDK will own client-side transport, schemas, language bindings, examples and compatibility tests. Existing script-api-contract.cjs is a prospective validation reference, not an exposed service.

Phase 13 prerequisites: versioned request/response protocol; explicit browser-side connection approval; per-client authenticated local transport; no public listener by default; least-privilege capability grants; tab/document/origin binding; expiration and revocation; cancellation and bounded payloads; safe semantic element discovery, inspection, reviewed interaction, navigation and bounded extraction using the existing browser automation gateway; allowlisted browser lifecycle events with backpressure and cancellation; user approvals; no arbitrary eval or raw CDP; private-tab exclusions; threat model, negative tests and controlled local fixtures.

Phase 14: Python and JS/TS clients, pinned compatibility matrix, installation docs, client test doubles and native integration tests. Names and method signatures remain provisional. Local shell/interpreter processes receive no browser credentials or access automatically. No SDK publication or repository mutation is authorized.

Phase 13 must map each prospective operation to the existing reviewed command executor/gateway and semantic element reference validation. Protocol version negotiation, request IDs, maximum message/event queue size, per-client capability grants, document/origin revalidation, scoped event subscription, cancellation, expiration and revocation are mandatory. Negative fixtures must cover unauthenticated or stale clients, origin/navigation changes, private tabs, oversized payloads, replay, revoked capabilities and arbitrary IPC/eval/CDP attempts. None of these endpoints is exposed by Phase 12.1. The SDK remains separate; Phase 14 owns client implementations.

Phase 12.2 qualifies the real user-controlled Linux shell and host tools; running Python/Node locally does not grant browser access. The future Phase 13 protocol must still authenticate each client, authorize explicit capabilities, bind tab/document/origin and revoke/expire grants. Do not inject SDK credentials into native shells or expose unrestricted local IPC. Phase 14 client repository remains separate and unchanged.

## Phase 13 implementation

Browser-side experimental protocol and internal reference clients exist; [v1 specification](../protocol/specification.md) is authoritative. Phase 14 owns production clients, schema conformance, exception types, event/cancellation handling, docs, packaging and independent review. SDK repository not modified.

## Phase 14 handoff

See [detailed handoff](sdk-handoff-phase14.md). Consume generated contracts from a verified browser checkout with revision/digest, not independently hand-maintained definitions. No production packages or SDK repository changes during Phase 13.1.

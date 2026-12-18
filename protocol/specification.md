# Bowl local automation protocol v1 (experimental)

Authoritative runtime definitions: [schemas.cjs](../src/core/protocol/schemas.cjs) and [contracts.cjs](../src/core/protocol/contracts.cjs). Export the machine-readable request, result, error, event and capability schemas with `node scripts/protocol-schema.cjs`; export exact revision/digest with `node scripts/protocol-schema.cjs --manifest`. See [method matrix](method-matrix.md), [event registry](event-registry.md), [synthetic examples](conformance-examples.json) and [SDK handoff](../docs/sdk-handoff-phase14.md). Zod runtime refinements (including unique capabilities, required result property and authorization) remain authoritative. This is an independent protocol, not JSON-RPC, WebDriver, CDP, Playwright or Selenium compatibility. Electron 45.8.0 / embedded Node 24.24.0 / Zod 4.6.7 are the pinned implementation baseline.

## Wire format

Linux AF_UNIX SOCK_STREAM at the path shown in trusted Automation Server settings. UTF-8 JSON, one object per LF-terminated frame; max 32768 request bytes excluding LF, 262144 response bytes including LF. No TCP, executable payloads or automatic discovery. Version 1 is the only accepted version; unsupported versions are rejected. Unknown envelope/parameter fields are rejected. Request IDs are 1–64 ASCII letters/digits/underscore/hyphen and unique for the connection. Session and instance identifiers are opaque.

First send:
```json
{"version":1,"id":"connect-1","method":"session.connect","params":{"instance":"INSTANCE","pair":"ONE_USE_64_HEX","label":"Local program","capabilities":["metadata"]}}
```
Placeholders are not usable credentials. Trusted UI approval must complete before the success response. Pairing expires after 60s, pending approval after 60s, approved sessions after 300s. Success has `result` with session, token (64 lowercase hex), instance, id, label, target (tabId, documentId, origin), capabilities, expires (epoch milliseconds), operation, quota (requestsRemaining, mutationsRemaining). All subsequent requests include instance/session/token at the envelope level:
```json
{"version":1,"id":"read-1","instance":"INSTANCE","session":"SESSION","token":"SESSION_64_HEX","method":"page.title","params":{}}
```
Success: `{"version":1,"id":"read-1","result":{"title":"Local fixture"}}`. Error: `{"version":1,"id":"read-1","error":{"code":"CAPABILITY_DENIED","message":"Capability not granted"}}`. Invalid uncorrelated frames may return null id and close. Never retry an ambiguous mutation. Events have version, event, sequence (monotonically increasing per connection), data; session.ended is a terminal notification even without subscription. No reconnect/resume using old tokens.

## Registry

| Capability | Methods | Parameters / result notes |
|---|---|---|
| Session control | protocol.info, session.info, session.capabilities, session.disconnect | empty object; protocol info includes instance and limits |
| Session control | request.cancel | id of in-flight request; requested and priorEffectsMayRemain |
| metadata | browser.version, tab.listAuthorized, tab.info, page.title, page.url, page.info | empty object; one authorized normal tab; URL is origin only |
| discover | page.scan | limit 1–100 default 50; elements, generation, possiblyTruncated |
| discover | element.list, element.find | offset/limit or name/optional role; cached session-scoped rows |
| discover | element.info, element.exists | ref; live node validation, stale reference error |
| interact | element.click, element.doubleClick, element.clear, element.focus, element.hover, element.check, element.uncheck, element.highlight | ref; explicit action review |
| interact | element.fill, element.select, element.press | ref/value max 256 chars; explicit review and existing command validation |
| interact | page.scroll | direction up/down/top/bottom; review |
| navigate | page.navigate, page.reload | url max 2048 chars (same origin only), or empty; review, dispatch acknowledgement, session ends |
| discover | wait.visible, wait.hidden, wait.exists, wait.enabled | ref, timeoutMs 100–10000 default 3000 |
| extract | wait.text | text max 256, same timeout; visible filtered text |
| extract | data.extractText, data.extractLinks, data.extractImages, data.extractTable | empty; existing bounded extraction formats, visible-only, no browser dataset overwrite |
| events | events.subscribe, events.unsubscribe | empty; subscribed flag |

References are opaque @ identifiers tied to issued scan generation and main frame, not selectors. A new scan (including another client's scan) invalidates previous generation. Scan returns ref, tag, role, name, visible, enabled, frame, generation; no input values. Results of mutations describe existing executor effects, not guaranteed business success. Navigation acknowledgement means dispatch only; new document requires new pairing. Browser operations serialize per target; no queued concurrent browser reads. Session control/cancellation may run during an operation.

Limits: 8 sockets, 4 approved clients, 128 request IDs including connect, 20 frames/s per connection, 12 mutation attempts/session, one in-flight browser operation per connection and target, bounded output/backpressure; session.info reports remaining quota, normal explicit disconnect terminates with SESSION_DISCONNECTED; 100 activity metadata entries. Normal operation deadline 20s, scan/navigation 30s, waits requested timeout plus 2s. Cancellation requests abort and drain; cannot reverse effects. No raw page evaluation, arbitrary selectors, privileged files, cookies, secrets, remote shell, network inspection, private tabs, tab creation or cross-origin navigation. Unimplemented methods return UNSUPPORTED_METHOD. See [errors](../docs/automation-errors.md), [events](../docs/automation-events.md), [threat model](../docs/automation-threat-model.md).

## Optional reviewed programs

Probe workflow.support with metadata and an empty object. The response contains version 2 and maxOperations 12. Treat UNSUPPORTED_METHOD as absence. The session.connect envelope, six capabilities and experimental wire version remain unchanged. New calls are opt-in. The method schema export describes exact requests and results.

- workflow.validate and workflow.run take only workflowId (saved UUID). Both require metadata, discover, extract and interact. Provide a v2 program for this origin with no runtime inputs, opaque references, navigation or dataset extraction. Validation returns operations and deadlineMs. A run reserves all 12 mutations from a fresh quota, even on denial. The browser reviews the saved definition and asks again for site interactions. Completion returns completedSteps and operations only.
- workflow.status, workflow.pause and workflow.resume take the live run request id on the same connection with interact. They return the current status and step. A pause request takes effect at a safe checkpoint. Resume only when paused. Inactive or mismatched IDs yield OPERATION_BUSY. Use request.cancel with the same id to stop.
- INVALID_REQUEST covers invalid definitions and IDs. TARGET_NOT_AUTHORIZED covers unsupported plans. CAPABILITY_DENIED, USER_DENIED and RATE_LIMITED remain distinct. The 120 second request ceiling includes native review. Earlier session expiry, cancellation or the plan deadline wins. Disconnection cancels. Inspect the page before any fresh review.

# Protocol v1 method conformance and semantics

This is a human-readable audit, not a second wire contract. Runtime authority: [request schemas](../src/core/protocol/schemas.cjs), [result/event contracts](../src/core/protocol/contracts.cjs), [server](../src/main/automation/server.cjs), [adapter](../src/main/automation/adapter.cjs). Generate exact schemas with `node scripts/protocol-schema.cjs`. Success-path native evidence at f459184dddf645804b7e1eb2d41291fb882e1419: [50078425144](https://github.com/0xBokare/zero-brouser/actions/runs/50078425144), all 42 registered operations including pairing. Every capability-protected method is separately tested for missing grant at the transport layer; every post-pairing method schema rejects unknown fields. This does not certify every possible negative scenario for every method.

All browser calls require the bound normal, active, visible, non-recovering target, main frame, original document and origin. A session control call also checks session expiry/target scope. Browser calls own the existing executor lock until drain or safe target disposal. No automatically retried write. Every interaction and navigation is reviewed once per request, not once per session. Generic browser errors are sanitized. See [errors](../docs/automation-errors.md). Default browser deadline 20s; scan/navigation 30s; wait timeout 100–10000ms plus up to 2s adapter budget; native calls may need longer to drain. Control methods do not acquire browser executor. Pairing/approval deadlines are 60s each.

| Method | Capability | Params | Result, side effect and qualification |
|---|---|---|---|
| session.connect | explicit trusted approval | instance, pair, label, capabilities | session token and scoped session record; actual Python/Node pairing |
| protocol.info | session | empty | version, instance, limits; native |
| session.info | session | empty | target, grants, expiry, operation, remaining quotas; native |
| session.capabilities | session | empty | granted identifiers; native |
| session.disconnect | session | empty | disconnected true; closes socket, cancels pending work; native |
| request.cancel | session | id | requested and priorEffectsMayRemain; abort, not rollback; native review/wait |
| browser.version | metadata | empty | product version; native |
| tab.listAuthorized | metadata | empty | one target metadata record, not browser-wide enumeration; native |
| tab.info | metadata | empty | scoped target and title; native |
| page.title | metadata | empty | bounded title; native |
| page.url | metadata | empty | url field holds origin ONLY; native |
| page.info | metadata | empty | scoped target and title; native |
| page.scan | discover | limit (1–100) | elements, generation, possiblyTruncated; replaces shared scan; native |
| element.list | discover | offset, limit | cached elements; native |
| element.find | discover | name, optional role | exact case-insensitive name, exact role, zero or multiple cached rows; native |
| element.info | discover | ref | live node validity, visible/enabled flags; cached name after identity check; native |
| element.exists | discover | ref | exists true for valid live reference; stale error otherwise; native |
| element.click | interact | ref | dispatched true, verified null; controlled form state |
| element.doubleClick | interact | ref | dispatched true, verified null; dblclick event fixture |
| element.fill | interact | ref, value | verified field-value; native value assertion |
| element.clear | interact | ref | verified field-value; native empty value assertion |
| element.focus | interact | ref | Focused; native activeElement assertion |
| element.hover | interact | ref | dispatched true, verified null; native hover event |
| element.check | interact | ref | checkbox-state or Already in desired state; native checked assertion |
| element.uncheck | interact | ref | checkbox-state or Already in desired state; native unchecked assertion |
| element.select | interact | ref, value | selection verified by exact native option label; native selection assertion |
| element.press | interact | ref, value | dispatched true, verified null; fixed supported keys, native key event |
| element.highlight | interact | ref | Highlighted; native overlay invocation, no pixel-perfect overlay assertion |
| page.scroll | interact | direction | before, after, max; native scrollY assertion |
| page.navigate | navigate | url | dispatched/authorizationEnds true, verified null; same-origin reviewed document transition, no cross-origin redirect |
| page.reload | navigate | empty | same dispatch result and authorization end; existing executor drains load; native |
| wait.visible | discover | ref, timeoutMs | matched true, condition, elapsedMs; native |
| wait.hidden | discover | ref, timeoutMs | matched true for still-connected, newly hidden reference; native |
| wait.exists | discover | ref, timeoutMs | matched true for live issued reference; native |
| wait.enabled | discover | ref, timeoutMs | matched true after enabled; native |
| wait.text | extract | text, timeoutMs | matched true, elapsedMs; bounded visible-text predicate; native |
| data.extractText | extract | empty | bounded string; native |
| data.extractLinks | extract | empty | bounded text/origin records, no path/query/fragment; native |
| data.extractImages | extract | empty | bounded alt, width, height; native |
| data.extractTable | extract | empty | tables of rows of cells; native and both PTY languages |
| events.subscribe | events | empty | subscribed true; native and transport isolation |
| events.unsubscribe | events | empty | subscribed false; native and transport isolation |

## Semantics to preserve in the SDK

- Page URL means **origin**, not the current full URL. Use a wrapper named origin or document the restriction; do not reconstruct a URL from browser history. No query/fragment/credentials exposed. Navigation input remains reviewed and same-origin.
- Opaque references belong to one tab/document/main frame and shared scan generation. A different client's scan may invalidate yours. Cached find/list is not a live locator. Empty result means no match in the cached scan, not proof of DOM absence (especially a truncated scan); multiple results are returned, not silently picked. A valid issued reference can become hidden or disabled. Removed/replaced nodes or changed semantic identities yield stale errors. `element.exists` does not currently produce false; invalid or detached references error. `wait.exists` is not an arbitrary locator wait. No auto-resolving stale mutation.
- Native action return shapes are deliberately preserved and defined per method in the exported result schema; SDK may normalize them locally but cannot promise business success. Focus/highlight/already-desired-state use fixed strings. Click, double-click, hover and press return dispatch acknowledgement only. A later cancellation or expiry does not reverse prior effects.
- Quotas include the connect request ID, control requests and valid rejected request IDs. Mutation attempts count after capability/parameter checks, including user-denied attempts. Quota and rate exhaustion fail closed; reconnect only by new user approval. No renewal or unattended workflow grant.
- Navigation (including same-document navigation and conservative frame transitions) ends document authority. Navigation acknowledgement is not load success. A blocked redirect must not escape the authorized origin. Re-pair after new document; no automatic reconnection. Active-tab switch revokes rather than follows.
- All result data is bounded. Oversized serialized output is rejected, not silently streamed. Existing extraction covers layout-visible main-document text, not exact pixel visibility or comprehensive confidential-content detection. Visible titles, accessible names and text can be confidential. Hidden referenced accessible labels and known sensitive fields are excluded. No cookie, storage, arbitrary eval, CDP, native shell or project-file endpoint.

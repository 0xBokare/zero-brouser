# Events and cancellation

Explicit events.subscribe / events.unsubscribe with events capability. Each connection gets monotonic sequence numbers. Current event names: tab.closed, page.navigationStarted, page.documentChanged, page.loaded, page.crashed, operation.started/completed/failed/cancelled, session.expired/revoked/ended. session.ended may arrive even unsubscribed. Events are scoped and carry bounded metadata, not network/page content. Some lifecycle transitions terminate the connection before later page events can be observed; no replay or delivery guarantee after disconnect. Socket output is bounded; slow peers disconnect. request.cancel accepts request ID; native operation remains locked until drained or target recovery; cancellation never reverses previously dispatched effects. Stop all and revocation abort live work; read-only calls also serialize on the target.

## Authoritative registry

See [v1 event registry](../protocol/event-registry.md). Explicit successful disconnect terminates with SESSION_DISCONNECTED, distinct from user revocation. page.loaded is conditional and not promised after navigation. See [lifecycle coverage](#phase-143-lifecycle). Slow readers may receive EOF without terminal notification. Never assume cancellation reversed effects.

## Phase 14.3 lifecycle

| Situation | Expected observation |
|---|---|
| Initial or delayed load | Pairing requires an idle, eligible document. A later subscription has no backlog. |
| Already subscribed and a load interval starts and stops in the same live document | At most one page.loaded per observed interval. It signals stopped loading, not application readiness or HTTP success. |
| Reload, history traversal, link navigation, redirects | A navigation start can precede document invalidation. Old authority ends. No destination load is forwarded to that client. Pair again after the destination settles. |
| Hash or same-document changes | May invalidate without a start notification. Never reuse the old references. |
| Failed or interrupted navigation | No success indication. The client may lose authority before failure is reported. |
| Close during navigation | tab.closed only for still-live scope. An ended session never follows a replacement tab. |
| Cancel | If still subscribed, observe the operation ID and cancellation or actual completion. Check effects before any new mutation. |
| Revoke, expiry, shutdown, broken socket | Revocation or expiry can precede session.ended. Abrupt EOF can omit both. Pending calls must settle and credentials must be discarded. |

Only sequence order on the same connection is meaningful. Transport tests inject eligible load notifications to exercise the positive case. Browser tests use real navigation to verify invalidation. No synthetic notification is evidence of native positive delivery.

# Events and cancellation

Explicit events.subscribe / events.unsubscribe with events capability. Each connection gets monotonic sequence numbers. Current event names: tab.closed, page.navigationStarted, page.documentChanged, page.loaded, page.crashed, operation.started/completed/failed/cancelled, session.expired/revoked/ended. session.ended may arrive even unsubscribed. Events are scoped and carry bounded metadata, not network/page content. Some lifecycle transitions terminate the connection before later page events can be observed; no replay or delivery guarantee after disconnect. Socket output is bounded; slow peers disconnect. request.cancel accepts request ID; native operation remains locked until drained or target recovery; cancellation never reverses previously dispatched effects. Stop all and revocation abort live work; read-only calls also serialize on the target.

## Authoritative registry

See [v1 event registry](../protocol/event-registry.md). Explicit successful disconnect terminates with SESSION_DISCONNECTED, distinct from user revocation. page.loaded is conditional and not promised after navigation; not individually qualified. Slow readers may receive EOF without terminal notification. Never assume cancellation reversed effects.

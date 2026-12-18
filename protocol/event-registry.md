# Protocol v1 event registry

Machine-readable payload schemas and enum names are generated directly from [contracts.cjs](../src/core/protocol/contracts.cjs). All events use {version, event, sequence, data}; version 1, monotonically increasing sequence per connection. A client must request events capability and subscribe. session.ended is the sole terminal notification that does not require subscription, including rejected/expired connection attempts. Transport closure can occur without a final event. No replay, durable event queue, automatic reconnect or promise of exactly-once delivery across process failure. Backpressure disconnects slow peers. Do not send or log tokens in client-supplied IDs/labels.

| Event | Data | Trigger / observed coverage |
|---|---|---|
| tab.closed | empty | scoped tab close begins; actual native test |
| page.navigationStarted | empty | scoped navigation begins, before document invalidation; actual native test |
| page.documentChanged | empty | scope invalidation detected by sweep; same-document and new-document paths |
| page.loaded | empty | did-stop-loading while still scoped; one per eligible interval at most, conditional on live document scope; no destination replay |
| page.crashed | empty | scoped guest render-process-gone before invalidation; actual native crash test |
| operation.started | id, method | browser request begins; native and socket tests |
| operation.completed | id | normal result sent; native/isolated-client tests |
| operation.failed | id, code | operation failure; native denial and stale/error paths |
| operation.cancelled | id, code | cancelled operation settles while connection remains; native wait/review |
| session.expired | reason | subscribed session expires; transport clock tests; not a wall-clock 5-minute native test |
| session.revoked | reason | subscribed session revoked; transport/native tests |
| session.ended | reason | terminal notification, may follow a normal disconnect, expiry, rejection or invalidation |

A navigation acknowledgement may precede session.ended and is not evidence of operation.completed or load success. A cancelled/closed session may not receive completion events from draining native work. Future SDK clients should fail pending promises on terminal event/EOF, clear credentials, keep the last observed sequence, and require explicit new pairing. Events intentionally exclude DOM content, network traffic, raw argument values and credentials.

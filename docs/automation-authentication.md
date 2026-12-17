# Authentication

One pending 256-bit random ticket bound to browser instance and selected normal tab/document/origin; issue only from focused trusted chrome. Ticket is consumed at valid connection and expires in 60 seconds. Connection requests require explicit user approval within 60 seconds; labels are unverified. Approved connection receives separate 256-bit session token, bound to its socket, expires in five minutes. Stored comparison uses SHA-256 and timingSafeEqual. No persistent credential store, shell environment injection or credential logging. Private 0700 random /tmp directory and 0600 socket; pinned directory FD, owner/inode/type checks, no stale-path reuse. Node's public net API does not expose Linux SO_PEERCRED here. Same account permissions are not a security boundary against malicious local software; token plus user review is required. Clipboard handoff has same-account exposure; hidden prompt is preferred. No automatic reconnect. Session expiry/revocation and process closure invalidate grants.

## Phase 13.1 checks

Pending approvals are invalidated on target loss; every actual guarded dispatch rechecks expiry and socket identity as well as scope, including after permission review. Wrong instance/token, concurrent one-use pairing, approval expiration and idle saturation are covered in transport tests. No peer-credential or same-UID isolation claim.

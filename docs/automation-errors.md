# Structured errors

The runtime error registry is in [schemas.cjs](../src/core/protocol/schemas.cjs). Responses contain code and bounded message only; no exception stack. Codes: INVALID_REQUEST, UNSUPPORTED_VERSION, UNSUPPORTED_METHOD, AUTHENTICATION_REQUIRED, AUTHENTICATION_FAILED, SESSION_EXPIRED, SESSION_REVOKED, CAPABILITY_DENIED, TARGET_NOT_AUTHORIZED, PRIVATE_TAB_DENIED, DOCUMENT_CHANGED, ORIGIN_CHANGED, STALE_ELEMENT, ELEMENT_NOT_FOUND, ELEMENT_NOT_INTERACTABLE, USER_DENIED, OPERATION_BUSY, OPERATION_CANCELLED, OPERATION_TIMEOUT, RATE_LIMITED, PAYLOAD_TOO_LARGE, BROWSER_UNAVAILABLE, INTERNAL_ERROR. A connection can close before an individual response; reference clients additionally expose local CONNECTION_CLOSED / INVALID_RESPONSE errors. Re-pair only on explicit user action. Never auto-retry an uncertain write. Stale references require a new scan; unknown methods fail closed.

## Phase 13.1 additions

SESSION_DISCONNECTED identifies graceful client termination in session.ended. The exported runtime error and per-method result schemas are authoritative. Reference clients discard malformed or mis-correlated responses and avoid logging peer-supplied error messages. Never retry uncertain mutations automatically.

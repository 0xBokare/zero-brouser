# Geolocation — provider and privacy gate

Status: denied by both production permission handlers; no provider configured or native geolocation test performed in Phase 10.2 initial audit.

Electron's [environment variable documentation](https://www.electronjs.org/docs/latest/api/environment-variables/#google_api_key) describes Google Cloud geolocation, an enabled API, a key and billing. The [Google Geolocation API setup](https://developers.google.com/maps/documentation/geolocation/get-api-key) requires credentials and warns against unrestricted keys. The [request specification](https://developers.google.com/maps/documentation/geolocation/requests-geolocation) describes IP fallback and Wi-Fi/cell observations; a network-based provider can expose network metadata, not merely coordinates. Exact pinned runtime and any supported alternative Linux location service remain to be qualified. No shared key, background lookup or synthetic coordinates in production. Offline/provider failure and accuracy must not be misrepresented.

Release decision: keep geolocation denied until provider ownership, disclosure/consent, credential restrictions, data handling, timeout and actual watch cancellation are qualified. User approval cannot imply provider availability. Require active secure main-frame exact origin/current document/session, foreground scope, bounded expiry, actual active-use indicator, private isolation and revoke. Do not transmit nearby wireless identifiers without informed authorization.

Test one-shot and watch separately: allow/deny, timeout/unavailable, deterministic test provider only, stale origin, private isolation, expiration, navigation/tab close, revoke and underlying watch cessation. Physical location and provider privacy are separate from synthetic permission UI tests.

## 2026-12-16 qualification

Extended CI 49815386567 passed isolated Chromium synthetic override: unavailable provider, one-time location, watch updates, watch continuation after policy revocation, fixture clearWatch and fresh-document denial. The continuing watch demonstrates that policy revocation is not cancellation. No actual provider, key, physical coordinates or production active-watch indicator was verified. Production remains denied.

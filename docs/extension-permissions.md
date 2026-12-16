# Permissions and approvals

Allowed: page.read, data.read, network.read, security.read and optional data.export (only with extraction). page.interact, browser.navigate, network.capture, security.test and all other capabilities are deliberately unsupported in extension SDK v1. The internal extension.manage capability is reserved for the trusted local UI/terminal, not a manifest permission.

Installation/update: native selection or real bundled ID → strict validation → preview exact normalized manifest, SHA-256 digest, old version, added/removed capabilities → one-use 60-second confirmation on same active normal tab/document. No install or execute on preview. Duplicate IDs, reserved namespace, invalid version, unsupported capability and stale review reject. Update must be same local ID, newer version, explicit confirmation, and installed disabled; prior approvals revoked. Checksum is integrity only, not publisher authenticity.

Execution: enable explicitly, prepare against active normal main-frame HTTP(S) tab with monitoring and recording stopped, review actual origin and actions, confirm one-use 60-second token bound to ID, version/digest, tab, document and origin. Re-read installed enabled definition and check scope before/after each shared handler. No hidden background mutation: only passive inspection and local dataset processing are allowed, even in the local Extensions workspace with native view hidden. Tab switch, navigation, debugger detachment, crash, stop and extension library changes revoke pending approval. No retries, no arbitrary host calls. Exports require separate user action, installed data.export, current document and unchanged approved-run dataset. Native save dialog, no supplied file paths. Cancelled operations keep native locks until drained. Private sessions denied.

## Mutation and quarantine revocation
Affected approvals and extension result references are revoked before manager mutations, including exceptions after replacement. Library revalidation denies quarantined or disabled execution and invalidates stale authorizations. Revocation does not delete datasets based on matching hashes. Phase 7.2 implements explicit dataset ownership and cross-producer lifecycle; content equality is not proof of ownership.

## Phase 7.2
Result and export authorization now require exact dataset identity/revision and producer scope, with the approved installed definition checked again after native save selection. Revocation does not rely on matching content or delete unrelated data.

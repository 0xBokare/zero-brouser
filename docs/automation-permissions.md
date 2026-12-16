# Automation permissions

Exact origin, active normal tab, current document, visible browser, main frame, no DOM watch or active recording are required. Capability preview uses only registered operations required by the validated plan: browser.navigate, page.read, page.interact, data.read. No tab-management or export capability in workflows. Existing per-action mutation confirmations remain in force outside trusted test fixtures. One-use 60-second approval is bound to definition digest; switching, navigation, stop and hiding the view revoke pending approval. No background execution. Navigation during a workflow is allowed only for its explicit open step within approved origin. Unexpected top-level navigation aborts. This is not a network firewall: page subresources and normal site behavior can still communicate with networks.

Only sender-validated app IPC accesses fixed local workflow storage; remote content cannot grant capabilities, read the library or request raw CDP/files. Main and preload do not expose general-purpose script execution. Cancel/timeout do not undo dispatched actions. Avoid secrets, external accounts and irreversible actions. See threat model.

## Phase 4.1
Detailed preview lists exact open destinations and semantic targets, branch paths, redacted literal or runtime value slots, and state-changing actions. Runtime values cannot change targets or capabilities. The gateway and native operation checks verify origin and current visible tab/document before dispatch. Approval is consumed once, revoked on scope change, expires after 60 seconds. No executable script privileges are exposed.

## Phase 8 reviewed sessions

Passive operations (scan, bounded extraction and tag-only DOM) remain nonmodal under registered capabilities. For eligible focus/hover/scroll, the native dialog can deny, allow once, or explicitly approve a reviewed session. The session is bound to tab ID, origin, document generation, frame ID and frame document, expires within 60 seconds and permits at most 12 actions including the first. Focus/hover/scroll may still trigger page events. Click, typing, keys, selection, credential-related actions and native exports are not covered; they require the existing independent review. Private contexts cannot acquire a reusable session. A changed scope, navigation, abort, stop, tool layout change or explicit automation revoke invalidates authority. No permanent grant or global bypass is added. Workflow and extension review gateways remain separate and retain their original scoped checks. Native dialog choice and reuse are qualification gates; unit tests cover session bounds, expiry, cancellation and revocation.

## Phase 9 review

Retain existing one-use declarative workflow approval as the mechanism for sequences. A new arbitrary interactive grant would enlarge the threat model and is not authorized. Any future sequence builder must bind exact origin, semantic targets, operation types and definition digest, stop on unexpected navigation/target changes/cancel, and retain independent sensitive-action safeguards. No new bypass is implemented.

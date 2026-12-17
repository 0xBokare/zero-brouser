# Current threat model

Scope: internal 0xOwl 0.0.1 at the verified Phase 10.3 base. This is an internal engineering model, not independent assurance. See [trust boundaries](trust-boundaries.md) and [historical threat model](../threat-model.md).

| Asset / actor | Entry point and risk | Current control | Residual risk |
|---|---|---|---|
| Main process / hostile remote page | Guest DOM, navigation, requests and input | Separate sandboxed guest, no privileged preload/Node, default TLS/web security | Chromium/Electron vulnerabilities, page races |
| Trusted chrome / compromised renderer | IPC and local state | Exact sender/frame/role, schema, context and capability validation; restricted local CSP | Trusted code compromise, missed semantic checks |
| User interaction / misleading page | Native focus, click, typing and scroll | Reviewed exact origin/doc/frame target, revalidation, scoped bounded grants | Native dispatch may race; indirect effects; no rollback |
| Profile / local same-user process | Local JSON, Chromium session, file paths | Profile lock, bounded schema, exclusive temporary writes, scoped cleanup | Plaintext, same-user filesystem tampering outside guarantee |
| Dataset / hostile content | Extracted text, names, exports | Bounded collection, producer identity/revision, native dialog, CSV mitigation | Visible secrets, incomplete detection and spreadsheet risks |
| Workflow / untrusted definition | Import, runtime parameters, plan approval | Strict schema, HMAC commitment, one-use expiry, shared executor | User-authored literal secrets, allowed actions still state-changing |
| Extension / untrusted package | Local JSON installation/update | Strict manifest, compatibility, reserved IDs, explicit enable/run, capabilities | No signed publisher identity, unsafe user choices |
| Network and security | CDP metadata, cookies, passive analysis | Opt-in redaction, bounded memory, private restriction, local inert test | Incomplete capture and false inference |
| Website permission / malicious frame | Notification/device/display request | Exact active secure main-frame scope, native confirmation, explicit hardware denial | Already-delivered OS notifications cannot be recalled |
| Supply chain / compromised dependency | npm, pinned Electron ZIP/runtime, Actions | Reviewed lock, checksums, sandboxed build, SPDX and retrieved hashes | Native advisory and linked-license gaps, unsigned artifact |

## Data flow

```mermaid
flowchart LR
  U["User"] --> R["Trusted local UI"]
  R --> I["Restricted preload and IPC"]
  I --> M["Main authority / executor"]
  M --> G["Sandboxed untrusted guest"]
  G -->|"Untrusted observations"| M
  M -->|"Validated local state"| P["Plaintext profile"]
  M -->|"Explicit native save"| F["User-selected file"]
  M -->|"Reviewed metadata only"| R
```

Trust assumptions: ordinary non-root OS, functioning Chromium sandbox, trusted local binaries and UI, authorized operator, no malicious same-user process. Do not relax sandbox/TLS/approval to pass tests. Device deferrals are scope decisions, not lifecycle proof. Physical and independent reviews remain blocked. [Internal findings](../security-review-phase-10.3.md) · [Advisories](../runtime-vulnerability-review.md).

# Engineering diagrams

These Mermaid diagrams describe current implementation at the Phase 10.3 base, not a roadmap. Default GitHub Mermaid themes keep labels readable without custom CSS. See [architecture](architecture.md) and [source map](source-code-map.md).

## System architecture

Local privileged code is separated from untrusted pages.

```mermaid
flowchart LR
subgraph Local["Trusted app"]
UI["React chrome"] --> P["Restricted preload"] --> I["Validated IPC"] --> M["Main controller"]
M --> E["Registry / Executor"]
M --> S["Profile stores"]
E --> W["Workflows / Extensions / Data / Network / Security"]
end
subgraph Guest["Untrusted guest"]
G["Sandboxed WebContentsView"]
end
E -->|"Fixed CDP/native operations"| G
G -->|"Bounded observations"| E
```

## Startup

Profile lock precedes local initialization; no sandbox bypass.

```mermaid
flowchart TD
A["Launch"] --> B{"Sandbox enabled?"}
B -->|No| X["Refuse launch"]
B -->|Yes| C["Legacy paths and profile lock"]
C --> D{"Own profile?"}
D -->|No| X
D -->|Yes| E["Initialize stores and trusted window"]
E --> F["Register IPC and load local renderer"]
F --> G["Consume eligible session or create new tab"]
G --> H["Restore tool layout"]
```

## Trust boundaries

Remote content cannot access the application preload.

```mermaid
flowchart LR
subgraph T["Trusted local main + renderer"]
R["Local React"] --> P["window.zero"] --> I["Main sender/frame/schema gate"]
I --> M["Privileged services"]
end
subgraph U["Untrusted remote"]
G["Guest DOM and script"]
end
M -->|"Fixed inspection and native input"| G
G -->|"Untrusted text/metadata"| M
G -.->|"No bridge"| P
```

## IPC lifecycle

Authority is established in main, not from renderer IDs.

```mermaid
flowchart TD
A["UI action"] --> B["Fixed preload method"] --> C{"Trusted sender and main frame?"}
C -->|No| X["Reject"]
C -->|Yes| D{"Schema and context valid?"}
D -->|No| X
D -->|Yes| E["Role/capability/scope checks"]
E --> F["Execute or reject"]
F --> G["Scoped result/state"]
G --> H["Renderer validates and drops stale response"]
```

## Browser tab lifecycle

Switch and navigation invalidate scoped authority; disposal may fail closed.

```mermaid
flowchart TD
A["Create tab / partition"] --> B["Attach active view"]
B --> C["Navigate / document change"]
C --> D["Revoke grants and invalidate refs/data"]
D --> B
B --> E["Switch: detach and revoke"]
E --> B
B --> F["Close or reviewed recovery"]
F --> G{"Target destroyed?"}
G -->|No| X["Block / quarantine"]
G -->|Yes| H["Private purge if needed"]
H --> I["Dispose or recreate"]
```

## Semantic discovery

Only supported frames/open shadows and bounded metadata.

```mermaid
flowchart TD
A["Scan active document"] --> B["Select supported same-origin frame"]
B --> C["Fixed isolated-world / AX discovery"]
C --> D["Bounded snapshot and aliases"]
D --> E["Resolve exact reference or role/name"]
E --> F{"Unique, fresh, complete?"}
F -->|No| X["Reject / rescan"]
F -->|Yes| G["Inspect or reviewed action"]
```

## Automation authorization

Native review and revalidation precede action; no automatic retries.

```mermaid
flowchart TD
A["Requested interaction"] --> B["Validate tab/doc/frame and target"]
B --> C{"Existing eligible scoped session?"}
C -->|No| D["Native review"]
D --> E{"Approved?"}
E -->|No| X["Deny"]
E -->|Yes| F["Revalidate identity and scope"]
C -->|Yes| F
F --> G{"Still valid?"}
G -->|No| X
G -->|Yes| H["Native dispatch and verify supported state"]
```

## Workflow execution

Strict plan, exact review, shared operation limits.

```mermaid
flowchart TD
A["Saved strict JSON"] --> B["Validate and bind parameters"]
B --> C["Plan / capabilities / HMAC commitment"]
C --> D["One-use approval"]
D --> E{"Exact scope and commitment?"}
E -->|No| X["Reject"]
E -->|Yes| F["Shared executor"]
F --> G["Registered operations and independent reviews"]
G --> H{"Guarded finalization?"}
H -->|No| X
H -->|Yes| I["Commit staged data / result"]
```

## Data and export

Producer ownership and native destination review.

```mermaid
flowchart TD
A["Fixed bounded extraction"] --> B["Per-tab dataset / job stage"]
B --> C["Guarded commit and producer revision"]
C --> D["Preview or transform"]
D --> E["Native export review"]
E --> F{"Identity / scope still valid?"}
F -->|No| X["Cancel / reject"]
F -->|Yes| G["Exclusive temporary write and publish"]
```

## Extension capabilities

No executable plugin or implicit grants.

```mermaid
flowchart TD
A["Local JSON / bundled catalog"] --> B["Strict manifest + compatibility"]
B --> C["Review install / confirm"]
C --> D["Explicit enable"]
D --> E["Prepare scoped capability plan"]
E --> F["One-use run approval"]
F --> G["Shared registered operations"]
G --> H["Owned result"]
H --> I["Explicit capability-scoped export"]
```

## Network capture

Retained metadata is not HAR or full traffic.

```mermaid
flowchart TD
A["Opt-in capture"] --> B["Tab CDP events"]
B --> C["Redact paths, query, headers"]
C --> D["Bounded memory rows"]
D --> E["List / filter / summary"]
D --> F["Passive security observations"]
E --> G["Reviewed JSON export"]
```

## Private session

No persistent partition cleanup on private close.

```mermaid
flowchart TD
A["New private tab"] --> B["Unique ephemeral partition"]
B --> C["No private history/library grant"]
C --> D["Close: cancel downloads"]
D --> E["Confirm target destruction"]
E --> F["Drain private transfers"]
F --> G["Clear session data/auth/connections"]
G --> H["Discard tab"]
E -->|"Failure"| X["Fail closed"]
G -->|"Failure"| X
```

## Download publication

Native approval, staged transfer, no-clobber publication.

```mermaid
flowchart TD
A["Scoped download admission"] --> B["Private temporary transfer"]
B --> C["Native Save As / risk review"]
C --> D{"Approved exact document?"}
D -->|No| X["Cancel and cleanup"]
D -->|Yes| E["Resume / receive bytes"]
E --> F["Exclusive destination stage"]
F --> G["Type, size, directory identity checks"]
G --> H["No-clobber hard link"]
H --> I["Cleanup staging"]
```

## Website permissions

Notifications only; hardware and location denied.

```mermaid
flowchart TD
A["Permission check/request"] --> B{"Notifications?"}
B -->|No| X["Deny"]
B -->|Yes| C{"Secure exact origin/doc/main frame, focus/gesture?"}
C -->|No| X
C -->|Yes| D["Native confirmation / default Block"]
D --> E["Memory record up to 10 min"]
E --> F["Revoke on switch/nav/reset/expiry"]
A --> G["Independent device/display handler"]
G --> X
```

## Build and release

Build verification is distinct from public release authorization.

```mermaid
flowchart TD
A["Exact source and lockfile"] --> B["npm ci, audit, typecheck, tests"]
B --> C["Native sandboxed suites"]
C --> D["Pinned runtime and package build"]
D --> E["Manifest / SPDX / hashes / native inventory"]
E --> F["Upload internal candidate"]
F --> G["Retrieve and verify exact bytes"]
G --> H["Physical, legal, independent gates"]
H --> I["Separately authorized integration/sign/release"]
```

# Terminal command reference

Source: [main registration](../../src/main.cjs), [extension registration](../../src/main/extensions/manager.cjs) and [registry/executor](../../src/core/commands.cjs), at Phase 10.3 base `f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9`. **126 registered command names**, including disabled script commands. The argument ranges are extracted from source; syntax and behavior are annotated. The registered capability column is extracted from the actual source registration defaults and overrides. The live `help` command is authoritative for runtime metadata. A capability label alone is not a grant: target, role, private state, manifest, document and native approval rules still apply. For example, element highlight has page.read metadata but follows the action approval path; workflow run has page.read metadata but the validated plan has its own required capability set.

## Conventions and scope

The displayed prompt is `bowl >`; type only what follows it. Quote arguments with spaces. Angle brackets denote required values; brackets optional values; never type these placeholders literally. Obtain actual IDs/references from the preceding list/scan, not invented identifiers. Commands are not shell commands. No unrestricted JavaScript, CDP or OS shell. Registry matches up to three command words, input bounded at 4096 characters. Results carry operation ID, tab ID, document ID, scan generation, command, duration, ok flag and data or error. Unknown commands, invalid arguments, stale targets, capability refusal, busy/timeout/cancellation and browser errors are distinct. A cancellation request cannot reverse dispatched effects.

Read-only discovery operates in the active document/selected supported same-origin frame; references expire on navigation or invalidation. Target interaction (including hover/focus/scroll) is reviewed through the native authorization gateway; no blanket loopback trust. Wait conditions default to 10000 ms, bounded 100–30000 ms. Press supports Enter, Tab, Escape, arrow keys, Home, End, Backspace, Delete, Space. Editable and sensitive controls are restricted. Extraction can still contain confidential visible text; review it. Native exports require explicit destination, ownership and scope checks. Workflows and extensions have separate one-use approvals; library/network/security/extension paths can reject private or hidden contexts. Script draft validation does not execute code. Security test is fixed local lab only. See [security boundaries](../security/trust-boundaries.md).

## Application and navigation

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `help` | 0–1 | `help [quoted-command]` | `page.read` | Registry help and argument/capability metadata |
| `version` | 0–0 | `version` | `page.read` | Application version |
| `stop` | 0–0 | `stop` | `browser.navigate` | Request cancellation; prior effects cannot be reversed |
| `automation revoke` | 0–0 | `automation revoke` | `page.interact` | Revoke current interaction session and workflow challenge |
| `open` | 1–1 | `open <http-url>` | `browser.navigate` | Navigate to HTTP(S) URL without embedded credentials |
| `back` | 0–0 | `back` | `browser.navigate` | Request previous history entry |
| `forward` | 0–0 | `forward` | `browser.navigate` | Request next history entry |
| `reload` | 0–0 | `reload` | `browser.navigate` | Request current document reload |
| `navigation stop` | 0–0 | `navigation stop` | `browser.navigate` | Stop loading and request cancellation |
| `demo open` | 0–0 | `demo open` | `browser.navigate` | Open fixed loopback practice page; not in private tabs |
| `page title` | 0–0 | `page title` | `page.read` | Current document title |
| `page url` | 0–0 | `page url` | `page.read` | Redacted current URL |
| `page info` | 0–0 | `page info` | `page.read` | Title and redacted URL |

## Tabs and recovery

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `tab new` | 0–0 | `tab new` | `tab.manage` | Create normal tab |
| `tab private` | 0–0 | `tab private` | `tab.manage` | Create isolated private tab |
| `tab list` | 0–0 | `tab list` | `page.read` | List numeric tab IDs |
| `tab switch` | 1–1 | `tab switch <id>` | `tab.manage` | Activate existing tab |
| `tab close` | 1–1 | `tab close <id>` | `tab.manage` | Close tab; pending operations may prevent close |
| `tab reorder` | 2–2 | `tab reorder <from-id> <to-id>` | `tab.manage` | Move tab before target position |
| `tab recover` | 0–1 | `tab recover [confirmation]` | `tab.manage` | Prepare or confirm disposal of crashed or cancellation-blocked target; follow returned one-use command |

## Discovery and frame scope

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `page scan` | 0–1 | `page scan [limit]` | `page.read` | Create scoped snapshot; default 200, 1–500 |
| `dom refresh` | 0–0 | `dom refresh` | `page.read` | Bounded DOM refresh in the selected document |
| `dom picker` | 0–0 | `dom picker` | `page.read` | Bounded DOM picker in the selected document |
| `dom cancel` | 0–0 | `dom cancel` | `page.read` | Cancel the active node picker |
| `dom changes` | 0–0 | `dom changes` | `page.read` | Bounded DOM changes in the selected document |
| `dom tables` | 0–0 | `dom tables` | `page.read` | Bounded DOM tables in the selected document |
| `dom data` | 1–2 | `dom data` | `data.read` | Preview selected visible table, list or repeated siblings |
| `dom dataset` | 4–4 | `dom dataset` | `data.read` | Stage reviewed page fields for the export dialog |
| `dom lists` | 0–0 | `dom lists` | `page.read` | Bounded DOM lists in the selected document |
| `dom links` | 0–0 | `dom links` | `page.read` | Bounded DOM links in the selected document |
| `dom forms` | 0–0 | `dom forms` | `page.read` | Bounded DOM forms in the selected document |
| `dom children` | 0–2 | `dom children` | `page.read` | Bounded DOM children in the selected document |
| `dom find` | 1–2 | `dom find` | `page.read` | Bounded DOM find in the selected document |
| `dom within` | 2–3 | `dom within` | `page.read` | Search descendants of a scoped reference with optional offset |
| `dom search` | 1–2 | `dom search` | `page.read` | Bounded DOM search in the selected document |
| `dom siblings` | 1–2 | `dom siblings` | `page.read` | Bounded DOM siblings in the selected document |
| `dom ancestors` | 1–2 | `dom ancestors` | `page.read` | Bounded DOM ancestors in the selected document |
| `dom inspect` | 1–1 | `dom inspect` | `page.read` | Bounded DOM inspect in the selected document |
| `dom parent` | 1–1 | `dom parent` | `page.read` | Bounded DOM parent in the selected document |
| `dom text` | 1–1 | `dom text` | `page.read` | Bounded DOM text in the selected document |
| `dom attributes` | 1–1 | `dom attributes` | `page.read` | Bounded DOM attributes in the selected document |
| `dom html` | 1–1 | `dom html` | `page.read` | Bounded DOM html in the selected document |
| `dom style` | 1–1 | `dom style` | `page.read` | Bounded DOM style in the selected document |
| `dom box` | 1–1 | `dom box` | `page.read` | Bounded DOM box in the selected document |
| `dom accessibility` | 1–1 | `dom accessibility` | `page.read` | Bounded DOM accessibility in the selected document |
| `dom highlight` | 1–1 | `dom highlight` | `page.read` | Bounded DOM highlight in the selected document |
| `dom selector` | 1–1 | `dom selector` | `page.read` | Bounded DOM selector in the selected document |
| `dom control` | 1–1 | `dom control` | `page.read` | Resolve an eligible control by exact node identity for the normal approval path |
| `dom bind` | 2–2 | `dom bind` | `page.read` | Verify selected main-document control identity against a durable JSON locator |
| `dom watch` | 1–1 | `dom watch` | `page.read` | Bounded DOM watch in the selected document |
| `dom tree` | 0–1 | `dom tree [limit]` | `page.read` | Tag-only tree in selected frame; default 300, 1–500 |
| `element list` | 0–2 | `element list [offset] [limit]` | `page.read` | Snapshot slice; default 0 and 50; limit 1–500 |
| `element info` | 1–1 | `element info <target>` | `page.read` | Resolved reference metadata without backend/context identifiers |
| `element search` | 1–1 | `element search <query>` | `page.read` | Filter snapshot by text query |
| `element filter` | 1–8 | `element filter <key=value> [key=value ...]` | `page.read` | Filter and paginate snapshot; see element targeting |
| `element refresh` | 0–0 | `element refresh` | `page.read` | Rescan up to 200 elements |
| `frame list` | 0–0 | `frame list` | `page.read` | Catalog of supported frame references |
| `frame select` | 1–1 | `frame select <frame-id>` | `page.read` | Choose catalog frame; stop watch first |
| `frame reset` | 0–0 | `frame reset` | `page.read` | Return to main frame; stop watch first |
| `page watch start` | 0–0 | `page watch start` | `page.read` | Start bounded mutation monitoring |
| `page watch stop` | 0–0 | `page watch stop` | `page.read` | Stop monitoring |
| `page watch status` | 0–0 | `page watch status` | `page.read` | Read monitoring status |

## Interaction and waits

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `click` | 1–1 | `click <target>` | `page.interact` | Dispatch native click; does not prove business success |
| `double-click` | 1–1 | `double-click <target>` | `page.interact` | Dispatch native double click |
| `fill` | 2–2 | `fill <target> <value>` | `page.interact` | Fill supported text field and verify observed value |
| `clear` | 1–1 | `clear <target>` | `page.interact` | Clear supported editable field |
| `check` | 1–1 | `check <target>` | `page.interact` | Check and verify checkbox |
| `uncheck` | 1–1 | `uncheck <target>` | `page.interact` | Uncheck and verify checkbox |
| `hover` | 1–1 | `hover <target>` | `page.interact` | Move native pointer |
| `focus` | 1–1 | `focus <target>` | `page.interact` | Focus supported control |
| `element highlight` | 1–1 | `element highlight <target>` | `page.read` | Highlight scoped target |
| `select` | 2–2 | `select <target> <label>` | `page.interact` | Select exact label in supported single-choice select |
| `press` | 2–2 | `press <target> <key>` | `page.interact` | Send allowed key |
| `scroll up` | 0–0 | `scroll up` | `page.interact` | Bounded upward scrolling |
| `scroll down` | 0–0 | `scroll down` | `page.interact` | Bounded downward scrolling |
| `scroll top` | 0–0 | `scroll top` | `page.interact` | Scroll to top |
| `scroll bottom` | 0–0 | `scroll bottom` | `page.interact` | Scroll to bottom |
| `scroll to` | 1–1 | `scroll to <target>` | `page.interact` | Scroll to supported element |
| `wait` | 1–1 | `wait <target>` | `page.read` | Wait for ready element; 10 s command timeout |
| `wait visible` | 1–2 | `wait visible <target> [ms]` | `page.read` | Wait for visibility |
| `wait enabled` | 1–2 | `wait enabled <target> [ms]` | `page.read` | Wait for enabled |
| `wait hidden` | 1–2 | `wait hidden <target> [ms]` | `page.read` | Wait for hidden |
| `wait exists` | 1–2 | `wait exists <target> [ms]` | `page.read` | Wait for existence |
| `wait text` | 1–2 | `wait text <text> [ms]` | `page.read` | Wait for matching page text |
| `wait url` | 1–2 | `wait url <url> [ms]` | `page.read` | Wait for URL condition |

## Extraction and datasets

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `extract text` | 0–0 | `extract text` | `data.read` | Capture visible text |
| `extract links` | 0–0 | `extract links` | `data.read` | Capture minimized link metadata |
| `extract images` | 0–0 | `extract images` | `data.read` | Capture image metadata, not image bytes |
| `extract table` | 0–0 | `extract table` | `data.read` | Capture structured table data |
| `extract element` | 1–1 | `extract element <target>` | `data.read` | Capture bounded non-editable element text |
| `data list` | 0–0 | `data list` | `data.read` | Dataset metadata and producer/revision |
| `dataset view` | 0–2 | `dataset view [offset] [limit]` | `data.read` | Read committed bounded preview and export availability; defaults 0,20 |
| `data preview` | 0–2 | `data preview [offset] [limit]` | `data.read` | Preview current dataset; defaults 0,20 |
| `data filter` | 2–2 | `data filter <column> <substring>` | `data.read` | Filter dataset rows |
| `data sort` | 1–2 | `data sort <column> [direction]` | `data.read` | Sort dataset; default asc, or desc |
| `data deduplicate` | 0–0 | `data deduplicate` | `data.read` | Deduplicate rows |
| `data columns` | 1–10 | `data columns <column> [column ...]` | `data.read` | Select 1–10 columns |
| `data clear` | 0–0 | `data clear` | `data.read` | Clear current tab dataset/result |
| `export json` | 0–0 | `export json` | `data.export` | Reviewed native JSON export of eligible data |
| `export csv` | 0–0 | `export csv` | `data.export` | Reviewed native CSV export with formula mitigation |

## Workflows and recording

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `studio` | 0–0 | `studio` | `page.read` | Open Automation Studio on a regular tab |
| `workflow list` | 0–0 | `workflow list` | `page.read` | List local saved workflows; private denied |
| `workflow validate` | 1–1 | `workflow validate <id>` | `page.read` | Return strict plan summary, capability and parameter requirements |
| `workflow prepare` | 1–2 | `workflow prepare <id> [parameter-json]` | `page.read` | Review plan; parameter JSON defaults to empty object |
| `workflow run` | 2–2 | `workflow run <id> <approval-token>` | `page.read` | Execute exact approved plan once |
| `automation status` | 0–0 | `automation status` | `page.read` | Current tab activity |
| `automation stop` | 0–0 | `automation stop` | `page.interact` | Cancel workflows and SDK connections |
| `workflow resume` | 0–0 | `workflow resume` | `page.interact` | Continue after review |
| `workflow step` | 0–0 | `workflow step` | `page.interact` | Advance a paused program |
| `workflow pause` | 0–0 | `workflow pause` | `page.interact` | Pause at checkpoint |
| `workflow show` | 1–1 | `workflow show` | `page.read` | Plan for a saved ID |
| `workflow logs` | 0–0 | `workflow logs` | `page.read` | Masked events |
| `wait condition` | 1–2 | `wait condition` | `page.read` | JSON condition and optional timeout in ms |
| `locator count` | 1–1 | `locator count` | `page.read` | Count JSON locator matches |
| `locator preview` | 1–1 | `locator preview` | `page.read` | Preview a JSON locator |
| `locator read` | 2–2 | `locator read` | `page.read` | Internal property read within reviewed program scope |
| `locator find` | 1–1 | `locator find` | `page.read` | Resolve one JSON locator |
| `workflow import` | 0–1 | `workflow import` | `page.interact` | No arguments. Choose JSON with the native dialog |
| `workflow export` | 0–1 | `workflow export` | `page.interact` | Supply one saved ID and review the destination |
| `workflow status` | 0–0 | `workflow status` | `page.read` | Current execution status |
| `workflow stop` | 0–0 | `workflow stop` | `page.read` | Request cancellation |
| `record start` | 0–0 | `record start` | `page.read` | Opt in to manual main-frame event recording |
| `record resume` | 0–0 | `record resume` | `page.read` | Resume recording where allowed |
| `record pause` | 0–0 | `record pause` | `page.read` | Pause recording |
| `record stop` | 0–0 | `record stop` | `page.read` | Stop recording and retain draft |
| `record discard` | 0–0 | `record discard` | `page.read` | Discard recorder state |

## Script drafts

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `script list` | 0–0 | `script list` | `page.read` | List local drafts; private denied |
| `script validate` | 1–1 | `script validate <id>` | `page.read` | Compile-only syntax diagnostics |
| `script prepare` | 1–1 | `script prepare <id>` | `page.read` | Disabled; returns UNAVAILABLE |
| `script run` | 1–1 | `script run <id>` | `page.read` | Disabled; returns UNAVAILABLE |
| `script stop` | 0–0 | `script stop` | `page.read` | Report disabled runtime |
| `script status` | 0–0 | `script status` | `page.read` | Report executionEnabled false |

## Network

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `network start` | 0–0 | `network start` | `network.capture` | Opt in to bounded per-tab metadata capture |
| `network pause` | 0–0 | `network pause` | `network.capture` | Pause capture |
| `network stop` | 0–0 | `network stop` | `network.capture` | Stop capture |
| `network status` | 0–0 | `network status` | `network.read` | Capture state |
| `network list` | 0–0 | `network list` | `network.read` | Retained redacted records |
| `network clear` | 0–0 | `network clear` | `network.capture` | Clear retained capture |
| `network summary` | 0–0 | `network summary` | `network.read` | Same-origin retained-row summary; not total traffic |
| `network info` | 1–1 | `network info <id>` | `network.read` | Redacted details of retained request |
| `network filter` | 1–5 | `network filter <key=value> [key=value ...]` | `network.read` | 1–5 filters: query,method,status,type,sort |
| `network export` | 0–0 | `network export` | `data.export, network.read` | Reviewed native redacted JSON export |

## Security

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `security overview` | 0–0 | `security overview` | `security.read` | Current origin and capture/finding summary |
| `security headers` | 0–0 | `security headers` | `security.read` | Passive header observations |
| `security cookies` | 0–0 | `security cookies` | `security.read` | Minimized cookie metadata |
| `security forms` | 0–0 | `security forms` | `security.read` | Passive form metadata |
| `security storage` | 0–0 | `security storage` | `security.read` | Storage-count observations |
| `security transport` | 0–0 | `security transport` | `security.read` | Transport observations |
| `security findings` | 0–0 | `security findings` | `security.read` | Current-origin findings |
| `security delete` | 1–1 | `security delete <id>` | `security.read` | Remove a finding by ID |
| `security scope` | 0–0 | `security scope` | `security.test` | Prepare one-use scope for fixed local lab |
| `security test` | 1–1 | `security test <approval-token>` | `security.test` | Run approved inert local checks; never submit |
| `security report` | 1–1 | `security report <format>` | `security.read, data.export` | Reviewed native report; json, md or html |

## Declarative extensions

| Command | Args | Syntax | Registered capability | Behavior and returned information |
|---|---:|---|---|---|
| `extension list` | 0–0 | `extension list` | `extension.manage` | List installed and bundled packages |
| `extension info` | 1–1 | `extension info <id>` | `extension.manage` | Installed manifest and enabled state |
| `extension install` | 0–1 | `extension install [bundled-id]` | `extension.manage` | Review bundled package or open native JSON chooser |
| `extension update` | 0–1 | `extension update [bundled-id]` | `extension.manage` | Review newer bundled package or use native local JSON chooser |
| `extension confirm` | 1–1 | `extension confirm <token>` | `extension.manage` | Confirm reviewed install/update once |
| `extension enable` | 1–1 | `extension enable <id>` | `extension.manage` | Enable reviewed installed package |
| `extension disable` | 1–1 | `extension disable <id>` | `extension.manage` | Disable package and revoke related authority |
| `extension remove` | 1–1 | `extension remove <id>` | `extension.manage` | Remove installed package |
| `extension prepare` | 1–1 | `extension prepare <id>` | `extension.manage` | Review one-use execution plan |
| `extension run` | 2–2 | `extension run <id> <token>` | `extension.manage` | Execute approved passive registered operations |
| `extension stop` | 0–0 | `extension stop` | `extension.manage` | Request cancellation |
| `extension status` | 0–0 | `extension status` | `extension.manage` | Current extension execution state |
| `extension result` | 1–1 | `extension result <id>` | `extension.manage` | Result metadata for reviewed package |
| `extension preview` | 1–3 | `extension preview <id> [offset] [limit]` | `extension.manage` | Owned dataset preview; defaults 0,20 |
| `extension filter` | 3–3 | `extension filter <id> <column> <value>` | `extension.manage, data.read` | Reviewed owned dataset filter |
| `extension sort` | 3–3 | `extension sort <id> <column> <direction>` | `extension.manage, data.read` | Reviewed owned dataset sort |
| `extension export` | 2–2 | `extension export <id> <format>` | `extension.manage, data.export` | Owned result with data.export capability; csv or json |

## Example: local fixture

```text
bowl > demo open
bowl > help "page scan"
bowl > page scan 100
bowl > element list 0 10
bowl > extract table
bowl > dataset view 0 20
bowl > export csv
```

Use a returned target with `element info`, or inspect it in the UI. Review any native approval/export; cancellation is valid. Close the terminal with its header control or Ctrl+backtick. For complete scope and errors see [automation](../user-guide/automation.md), [workflow format](../workflow-format.md), [extension SDK](../extension-sdk.md), [network inspector](../network-inspector.md), [data ownership](../dataset-ownership.md) and [terminal guide](../user-guide/terminal.md).

## Argument and error details by command family

- **Application/navigation:** open accepts only validated HTTP(S) URL without credentials; back/forward/reload request native navigation rather than proving completion. help accepts a quoted command name; unknown help topic returns UNKNOWN_COMMAND. Tab IDs are numeric, from tab list. tab recover uses the exact returned one-use confirmation (not a guessed token); busy or unconfirmed disposal fails closed.
- **Discovery:** page scan and dom tree accept integer limits 1–500. element list accepts nonnegative offset and limit 1–500. element filter uses supported key=value terms such as role=button, visible=true, enabled=true, offset=0, limit=50. Frame IDs and opaque references are generated by the current document; stale/foreign references, ambiguity or incomplete discovery reject. Scan again after scope changes.
- **Interaction:** use real scanned references, or exact supported role/name descriptions; e.g. `wait visible "role=button;name=Submit" 5000` on the synthetic registration fixture. select accepts an exact option label, press an allowed key, fill a quoted value. Do not use real credentials. Review native prompts; DENIED, STALE, UNAVAILABLE or DISCOVERY_LIMIT are possible, not reasons to bypass approval.
- **Data:** use column names returned by preview; `data sort column1 asc` applies only when column1 exists. Offset/limit defaults are 0/20 for previews. Extraction excludes known sensitive editable controls where supported; exports can be canceled and require valid producer ownership. CSV/JSON formats only for dataset export.
- **Workflow/script:** use actual saved library IDs, quoted runtime JSON only where accepted (default {}), and the returned approved command before expiry. Unsupported or invalid plans reject, private library paths deny, script prepare/run return UNAVAILABLE. Do not infer execution from draft validation.
- **Network/security:** start before navigation on a controlled normal tab. `network filter method=GET sort=newest` uses documented filters; sort also supports duration/size. Request/finding IDs come from list/findings. `security report json` requests native save; md/html also supported. Local active check requires the returned security scope token, never a guessed value. Private or unavailable targets deny.
- **Extensions:** `extension info zero.table-exporter` requires that bundled ID actually be installed. `extension install zero.table-exporter` requests review; no ID opens native chooser. Update accepts a bundled ID or chooser; compatibility/version/review may reject. Confirm/run require returned tokens and exact scope. `extension preview zero.table-exporter 0 20` requires owned current result; transforms/export reject stale producer/revision or missing capability. Never auto-run a returned token command.

For each command, type `help "command name"` with its actual name to inspect runtime metadata (e.g. `help "extension export"`). For no-argument rows the syntax itself is the valid command; for argument rows replace placeholders with actual fixture values. The examples are illustrative, not a script to run unattended.

## Maintenance

Run `node scripts/docs-check.cjs` from the repository root to compare every table name and argument range with the registration sources. A source registration shape the checker cannot recognize fails closed. This is a static inventory, not a runtime capability test.

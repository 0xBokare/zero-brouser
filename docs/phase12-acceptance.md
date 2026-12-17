# Phase 12 implementation and acceptance

Base: verified Phase 11 revision `990e7383cccae37645471ae681fc5b8b6c10d6dd`, open PR #16. Phase 12 draft PR [#17](https://github.com/0xBokare/zero-brouser/pull/17) targets that branch, not the default branch. Browser and SDK repositories remain separate. SDK repository inspected empty; no changes or publication.

## Verified results

- [Full regression CI](https://github.com/0xBokare/zero-brouser/actions/runs/50036956496), revision `cb42bb3`: all checks successful, including actual packaged launch, unpacked helper and release inventory. This predates the packaged PTY execution test.
- [Expanded native acceptance](https://github.com/0xBokare/zero-brouser/actions/runs/50037773582), revision `c9a4d05`: seven of seven stages, actual Bash/Python/Node scripts, Python and Node REPLs, native UI placement preserving PID, workspace revocation and process cleanup.
- [Bounded stability](https://github.com/0xBokare/zero-brouser/actions/runs/50035497747), revision `862e37f`: PASS. Earlier native implementation checkpoint only.
- [Dependency lock review](https://github.com/0xBokare/zero-brouser/actions/runs/50032281610): npm-generated pinned CodeMirror 6 dependencies, zero reported audit vulnerabilities at review.
- [Native gallery](assets/phase12-screenshots/README.md): 18 distinct WebP captures with source metadata and SHA-256 hashes.
- [Full push CI](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584) and [full PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/50037784416), implementation/test revision `c9a4d05`: both PASS; 204/204 tests, zero skipped/failures, npm audits zero reported vulnerabilities, actual extracted AppImage native Bash test (`PHASE12_PACKAGED_PTY_PASS`), native sandbox-enabled packaged launch, graceful shutdown, and retrieved artifact byte/SBOM verification.
- [Packaged terminal screenshot and logs](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17107958708): actual screenshot `phase12-packaged-terminal.png` was visually inspected; the proof marker was verified on disk by the smoke test. The screenshot remains in the verified artifact.
- [Documentation validation](https://github.com/0xBokare/zero-brouser/actions/runs/50039085169) and [PR documentation validation](https://github.com/0xBokare/zero-brouser/actions/runs/50039100271) passed at `17ca30f` (including the 18-image manifest). A later documentation/workflow-only revision `36b5d84` had a push CI desktop-state timeout, despite both c9a4d05 full runs passing; exact-current-head CI is a separate gate. No skipped/failed check is relabelled PASS.

| Acceptance criterion | Status | Evidence / limit |
|---|---|---|
| Real OS shell | PASS | Actual Linux Bash PTY native test |
| Native terminal commands | PASS | pwd, TTY, resize, Ctrl+C, script run |
| Original browser console | PASS | Existing regressions and native profile switch |
| Terminal profiles | PARTIAL | Bash/Python/Node verified; default shell detection, optional Zsh/Fish not exhaustively exercised |
| Multiple independent sessions | PASS | Six sessions in expanded native run |
| Process ownership independent of view | PASS | Main-owned PID |
| Supported layout movement preserves active processes | PASS | Right/bottom, hide, embedded float, detach/reattach; center and concurrent splits not implemented |
| Open local project folders | PASS | Actual GTK picker |
| Inspect/manage authorized files | PASS | Project unit and native create/read/save; limited lazy enumeration, conservative symlinks, nonrecursive delete, no watcher |
| Create/edit local source | PASS | CodeMirror native save/undo/redo, multiple tabs |
| Python and Node interpreter sessions | PASS | Native interactive REPLs |
| Explicit local script execution | PASS | Python, Node and shell exited 0 |
| Workspace trust | PASS | Restricted launch denied; explicit trust; revocation terminates app-owned sessions |
| Remote pages cannot access local bridge | PASS | Guest lacks zero/require/process; wrong owner denied; existing isolation regressions |
| Native packaging | PASS | Actual extracted AppImage Bash execution and shutdown; verified package bytes and SPDX inventory on c9a4d05; physical FUSE launch not tested |
| Existing browser and permission enforcement | PASS | Full regression CI at cb42bb3 |
| Regression tests | PASS | c9a4d05 full push and PR CI, 204/204; later documentation-only rerun timeout recorded, current-head checks separate |
| SDK separation | PASS | No listener/credentials or SDK code |
| Documentation | PASS | 18-image manifest and current docs validation at 17ca30f; final docs-only commit checks separate |

## Resource measurements

Expanded synthetic native fixture Electron working-set sum: browser only 513216 KiB (4 processes), project + Bash 769904 KiB (5 processes), six sessions 811388 KiB (5 processes). Electron metrics exclude external PTY helpers and shell/interpreter children. These are CI snapshots, not total memory or a physical Kali qualification. No claim of low-resource performance improvement.

## Implementation notes

Linux-only CPython stdlib controlling PTY backend, selected instead of introducing an unverified node-pty Electron ABI binary. System /usr/bin/python3 required; Node and additional shells optional. CodeMirror 6 lazy-loaded as bundled frontend. No production remote browser protocol, SDK implementation, unrestricted CDP or eval bridge. Native local programs run with user's OS privileges after explicit trust; not a sandbox. Root-scoped explorer uses Linux directory descriptors, O_NOFOLLOW, bounded reads, atomic replacement and conflicts. Same-user mutation races cannot be eliminated completely with this design; separately daemonized processes can escape session-based cleanup. No automatic command restoration. Up to six terminal sessions and 12 editor buffers; no LSP, recursive filesystem search, terminal split/center, multi-root or continuous file watcher. Terminal restore replays bounded ANSI output, not a full emulator state snapshot.

## Verified internal candidate

Revision `c9a4d05d47e83154914e5b65e65c964d63dc67a7` (push run). [Unsigned Linux x64 AppImage artifact](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17106644336), [internal candidate including SPDX and checksums](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17106429950). File `0xOwl-0.0.1-linux-x64.AppImage`, 128174584 bytes, SHA-256 `40cf7002b2e9d8d33abb1afaca4337a202d9d8e7c6f62b63b36d3455d71e1bc3`. Electron 45.8.0, Chromium 156.0.8078.149, embedded Node 24.24.0. CI artifact only, not a public release, not signed or attested. The PR merge-ref artifact has its own distinct checksum; do not substitute it for this push build.

## Release gate

Phase 12 functional native development foundation passes the scoped desktop tests and actual extracted AppImage PTY qualification. Final exact-revision CI, physical Kali/AppImage testing, optional profile coverage, limitations and independent security review remain prerequisites to claiming full acceptance. Phase 13 design can use the documented boundary, but do not expose a protocol until the security and acceptance gates are addressed. No merge, rename, signing, release or SDK publication.

## Phase 12.1 — scoped engineering and qualification

Starting PR head: `55903a9afe7c053cd55f6c46476c5f5f12e4d4d4`. Continue draft [PR #17](https://github.com/0xBokare/zero-brouser/pull/17) on the same branch; no merge, rename, version bump, release, signing, attestation or SDK changes. Local container GitHub DNS prevented a local checkout; source changes used the connected repository and hosted CI.

### Exact revision evidence

- Original [push run 50039554202](https://github.com/0xBokare/zero-brouser/actions/runs/50039554202) was cancelled approximately at the 20-minute job timeout after successful migration/rollback probes. The default-profile launch stage stopped emitting progress; timeout is likely but underlying stall and cancellation actor are not established. [PR run 50039562597](https://github.com/0xBokare/zero-brouser/actions/runs/50039562597) succeeded. Bounded launch/shutdown diagnostics at `e9ea399519d70f5dbd80e8a14d552c8508aa97b3` passed [push](https://github.com/0xBokare/zero-brouser/actions/runs/50044492083) and [PR](https://github.com/0xBokare/zero-brouser/actions/runs/50044500000).
- `345643b02dde09f1e3b13b6979071447475af5e4`: per-buffer CodeMirror state, native undo/redo across tabs; [native PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50044947097). Recursive search at `4798515` passed backend but subsequent [native GUI run](https://github.com/0xBokare/zero-brouser/actions/runs/50045271200) failed. A later enabled-control wait corrected the fixture; do not count the failed run as passed.
- `dd8de9c`: execution controls, interpreter/cwd and stop/restart. Initial optional-profile workflow syntax failed [50045716564](https://github.com/0xBokare/zero-brouser/actions/runs/50045716564); corrected at `57efdf8`. Zsh first-use prompts consumed test input; failures [50046019924](https://github.com/0xBokare/zero-brouser/actions/runs/50046019924), [50046384414](https://github.com/0xBokare/zero-brouser/actions/runs/50046384414), [50046661991](https://github.com/0xBokare/zero-brouser/actions/runs/50046661991) retained. Controlled temporary ZDOTDIR and actual prompt readiness, without modifying production shell startup, resolved this fixture issue.
- `c3c3547`: 48 bounded directory watchers, debounce, external editor conflicts and root identity invalidation. `5dd518fe82bed84085ed11f12facc85acb1f5b6e`: cleanup of invalidated project, initial PTY dimensions, Zsh fixture. [Native PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50047194674) includes all optional profiles, search, external conflict and cwd. [Full push PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50047194644): 208 passed, 2 skipped of 210 tests (optional shells not installed in main CI); audits zero reported vulnerabilities; extracted AppImage PTY PASS; independent CI retrieval, inventory and SPDX validation PASS. This is before split/center changes.
- `4ecef033fd49ad330cb9d6313e48e768efc1b76b`: main-owned terminal groups, [native PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50047512318). `448e22de220a18df1a23c3fea6c826d9c4cb9387`: center and split UI, [native PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50047879571), 13/13 backend, 7/7 stages.
- `80dc95a080fea5e2165b5656f6932188b38cc685`: splitter controls, PTY shell semantics and process-tree measurements. [Native PASS](https://github.com/0xBokare/zero-brouser/actions/runs/50048163347), 15/15 backend tests, 7/7 desktop stages, zero skipped. [Push CI](https://github.com/0xBokare/zero-brouser/actions/runs/50048163309) and [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/50048172801) tracked separately; do not infer pass from scoped run. [Native diagnostics and actual screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/50048163347/artifacts/17111129841); archive SHA-256 recorded by provider: `1f492e5082e6a95f518b8563c529e6b902bfa54662098440ff72b3a256247f6a`. Individual PNG checksums not independently retrieved here.
- `999e19a1d1af8cf802e84b94cf6cfa18b88ac348`: added live two-session input, actual pointer splitter and optional-shell screenshot tests. [Native run](https://github.com/0xBokare/zero-brouser/actions/runs/50048648471), [push](https://github.com/0xBokare/zero-brouser/actions/runs/50048648722), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/50048657718). Results pending at this record's preparation. Check exact current head before declaring qualification.

### Phase 12.1 gate matrix

| Gate | Status | Evidence / remaining scope |
|---|---|---|
| A baseline and CI | PARTIAL | Cancellation likely timeout; paired correction PASS, latest full CI pending |
| B PTY | PARTIAL | Real Linux TTY, job interruption, variables/pipes/redirection/Unicode/no-echo input, resize stress, bounded output and EOF PASS; interactive nano/vim/top, unexpected helper/renderer failure not exhaustively verified |
| C shell profiles | PASS | Default, Bash, Zsh, Fish, Python, Node covered at 80dc95a hosted checkpoint; installed paths and real execution; host startup varies |
| D terminal splits | PARTIAL | Horizontal/vertical, simultaneous sessions, group move/collapse/maximize, stable IDs/PIDs, keyboard sizing PASS; pointer/focus additional tests pending; one global split orientation |
| E placement | PARTIAL | Existing four edges, hidden/maximized, floating and detached; center and native transition PASS; physical pointer docking and separate console/system coexistence outstanding |
| F continuity | PARTIAL | Stable sessions and bounded ANSI replay; exact scroll/cursor/alternate screen restoration, pending input and full-screen transfer not promised |
| G file watching | PASS | Bounded Linux watchers, root replacement and cleanup, conflict preservation native/backend PASS at 80dc95a; not a recursive whole-tree watcher |
| H file explorer | PARTIAL | Bounded recursive name search, cancellation, root scope, previous CRUD; all adversarial same-user races cannot be eliminated |
| I editor state | PARTIAL | Per-buffer in-memory undo/redo and settings; native tab-switch PASS; all detach/remount/selection/scroll permutations not verified; editor is main-only |
| J execution | PARTIAL | Validated interpreter/cwd, new PTY, stop/restart and nonzero exit PASS; managed injection into current shell not supported, venv/custom executable selection not implemented |
| K trust | PARTIAL | Restricted/trust/revocation/root replacement and unsaved conflict coverage; broader adversarial matrix pending |
| L security | PARTIAL | Exact trusted local sender and visible group reads/resizes, focused active input, filtered control strings, native guest/wrong-owner denial; independent review, abnormal helper failure and exhaustive stale-owner tests open |
| M performance/stability | PARTIAL | Full tree measurements and eight repeated terminal cycles; longer project/editor/detach/watcher loops and 2 CPU/8 GB constrained run pending |
| N accessibility/physical | BLOCKED | Hosted keyboard/X11 only, physical Kali, Wayland, multi-monitor/scaling and independent review pending |
| O packaging | PARTIAL | 5dd518f extracted AppImage and retrieval PASS, post-split candidate pending exact-head CI |
| P regression | PARTIAL | Dedicated 15/15 + 7/7 at 80dc95a; final push/PR regression, audits and package results pending |
| Q SDK readiness | PASS | Design boundary only; separate empty SDK repository unchanged; no protocol implementation or credentials |

Original Phase 12 acceptance criteria above are historical evidence, not a blanket assertion for new revisions. Phase 12.1 source checkpoints preserve actual shell, console, session ownership, root picker, editor, local scripts, explicit trust, remote guest denial and SDK separation; native evidence is revision-bound. No release authorization.

### Full process-tree resource snapshots

Actual [80dc95a native run](https://github.com/0xBokare/zero-brouser/actions/runs/50048163347): Linux 7.0.0-1020-azure x64, 4 logical CPUs, 15,984 MiB RAM, hosted X11. Process-tree counts/RSS (KiB)/summed process-lifetime CPU percent: browser 9/756220/138.9; editor 9/923628/34; Bash 11/979608/20.5; Python REPL 13/1007880/24; Node REPL 15/1070024/27.3; overlay 16/1244036/39.9; detached 16/1252024/38.9; split 15/1110836/17.5; multi 15/1112568/17; cleaned after 1 second 9/1010672/15.1. RSS sums shared pages, CPU is lifetime average not interval utilization. External count includes non-Electron descendants such as PTY helper and shell, not just shells. Not physical or low-resource qualification; no leak-free claim.

### New internal candidate checkpoint (before splits)

`5dd518fe82bed84085ed11f12facc85acb1f5b6e`, [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/50047194644), [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/50047194644/artifacts/17114250233), [candidate with inventory, SPDX and checksums](https://github.com/0xBokare/zero-brouser/actions/runs/50047194644/artifacts/17114180247). AppImage SHA-256 `787f924486d84607b930a081bea4a2e6741dea79d7bceced57d227bbe8f911b6` from independently retrieving CI job [154287644513](https://github.com/0xBokare/zero-brouser/actions/runs/50047194644/job/154287644513). Do not use this digest for a later build. Actual extracted AppImage, not physical FUSE launch. No release, signing or attestation.

### Physical and independent handoff

Use [maintainer physical checklist](maintainer/physical-testing.md) with exact source revision and matching candidate SHA-256. On an ordinary non-root Kali desktop, verify actual AppImage launch (record FUSE vs extraction), sandbox, offline launch, Bash/default/Zsh/Fish, Python/Node, nano/vim/top, clipboard, file create/rename/delete/search/watch/conflicts, editor tabs, cwd selection, split/center/edge movement and resizing, floating/detached, running processes during movement, compact sizes/scaling and multi-monitor, X11/Wayland, close/revoke and general browsing. Record genuine screenshot/log evidence with sensitive data removed. Independent security and accessibility review, licensing, legal/naming clearance, provenance and repository integration approval remain external release blockers. Camera, microphone and geolocation stay disabled per approved first-alpha deferrals. Do not start protocol implementation until remaining engineering/security qualification is reviewed.

## Phase 12.2 — Native Linux host parity

Starting head 82ae25d6eeda1a7616ba23f7f42c2359285a4748; existing [draft PR #17](https://github.com/0xBokare/zero-brouser/pull/17). Connected repository edits only (local checkout blocked by DNS). No SDK changes, merge, rename, release, signing, attestation or version bump.

### Verified checkpoints

- [50048648471](https://github.com/0xBokare/zero-brouser/actions/runs/50048648471) failed with duplicate target declaration. [50049314222](https://github.com/0xBokare/zero-brouser/actions/runs/50049314222) failed on legitimate nonvisible-tool rejection rather than expected denied string; [50049322432](https://github.com/0xBokare/zero-brouser/actions/runs/50049322432) passed separately. Commit bb0151b corrected duplicate syntax, added preflight and verifies exact allowed rejection states plus no layout mutation. Subsequent dedicated runs exposed a singleton-group test sequencing issue; the test now waits for the UI selected session and actual target option before moving the singleton. Both backend and DOM collapse are asserted. A historical profile launch hit a bounded shutdown timeout on pinned Phase 9 source; fcc3086 selects actual owner PID and waits for initial window readiness, without changing historical source or shutdown markers.
- bae6de8 host environment filtering; 30db2b2 observed descendant/unknown helper cleanup; 28b1c55 cleanup reaping deadline and tests; 5900359 explicit custom executable identity/path; fcc3086 mode/profile preferences. All preserve actual controlling PTY and separate console.
- Intermediate host parity runs [50054315689](https://github.com/0xBokare/zero-brouser/actions/runs/50054315689), [50054617319](https://github.com/0xBokare/zero-brouser/actions/runs/50054617319), [50054847306](https://github.com/0xBokare/zero-brouser/actions/runs/50054847306), [50055185299](https://github.com/0xBokare/zero-brouser/actions/runs/50055185299) failed elevated interruption fixture (chained marker lost on SIGINT, then malformed PID marker). Corrected fixture observes actual UID 0 process and its exit, then separate shell status input. Failed runs remain failures.
- [50055353868](https://github.com/0xBokare/zero-brouser/actions/runs/50055353868), revision de9c94500b87fc7b6df0111b511aade0ea7cd961: dedicated native PASS, 19/19 backend with zero skipped; all 7 native desktop stages; actual host parity. Commands confirmed genuine non-root TTY, home and host tool resolution, filesystem access outside root, functions/aliases/glob/pipes, Python and Node argv, real venv activation/continuity, Git, apt/dpkg/npm queries, Ctrl+Z/fg/Ctrl+C, nano/vim/top/less exit. Alternate-screen evidence nano/vim/less, not top. GCC/Clang/Make/Rust/Cargo/Go/Java/TypeScript/pipx/Conda/htop/tmux discovered, not comprehensively executed; pnpm/nvm/fnm absent. Installed GNU hello using real sudo apt-get in explicitly authorized disposable hosted runner; host dpkg DB and independently invoked executable verified, install and verify exit 0. Elevated fixture interrupted via PTY Ctrl+C, status 130, 282 ms observed. Noninteractive sudo only, no password authentication tested. [Job logs](https://github.com/0xBokare/zero-brouser/actions/runs/50055353868/job/154312055812); [native screenshot/log artifact](https://github.com/0xBokare/zero-brouser/actions/runs/50055353868/artifacts/17118450827), archive provider SHA-256 f4987f723bd1af9b740794aad184fdf83c96c923704736e76a0e7552868b5089; not individually downloaded/visually inspected. Full push/PR [50055353833](https://github.com/0xBokare/zero-brouser/actions/runs/50055353833) / [50055365433](https://github.com/0xBokare/zero-brouser/actions/runs/50055365433) separate.
- Prior [full push PASS 50054847205](https://github.com/0xBokare/zero-brouser/actions/runs/50054847205) at d83efdb8aed3df67450828b69fcdfcff1c9d45aa: 214 passed, 2 skipped, 0 failed of 216 main tests; zero reported full and production audit vulnerabilities; actual extracted AppImage host PTY proof and retrieved bytes/SPDX/inventory PASS. [Unsigned AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/50054847205/artifacts/17116879402), [internal candidate with inventory](https://github.com/0xBokare/zero-brouser/actions/runs/50054847205/artifacts/17117339016), exact AppImage SHA-256 f4c39e70024928810b5646014c10e2a4d35501a69e83f0d95fabb39c49ad1072. This predates preference and later native fixture corrections, so not final head qualification.
- 4628e7c3cb3d4bd9d736756ebd335a4df1262c38 adds lexical system profile path, actual custom venv execution, elevated close/helper-loss checks, repeated watcher cleanup, real desktop host tool/package/full-screen evidence, two-CPU-affinity native desktop fixture, unpacked and extracted host PTY package smoke. [Native](https://github.com/0xBokare/zero-brouser/actions/runs/50056166900), [push](https://github.com/0xBokare/zero-brouser/actions/runs/50056167052), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/50056178138) pending when recorded. Exact-head checks must not be inferred from earlier results.

### Resource record

de9c945 hosted X11 Linux 7.0.0-1020-azure, 4 logical CPUs, 15,984 MiB RAM. Full process-tree counts/RSS KiB: browser 9/744872, editor 9/921132, Bash 11/978108, Python REPL 13/1006740, Node REPL 15/1069188, overlay 16/1241900, detached 16/1248480, split 15/1108700, multiple 15/1109228, after cleanup 9/993816. Lifetime CPU percentages respectively 133.1,31.5,19.3,21.7,24.6,43.1,45.7,16.9,16.8,14.5. Summed RSS can double-count shared pages; CPU is lifetime average, not instant utilization. Process count returns to baseline, memory does not; no leak-free claim. Physical two-core/8GB remains unverified.

### Phase 12.2 gate matrix (scoped checkpoint, not final-head acceptance)

| Gate | Status | Scope and limits |
|---|---|---|
| A known CI failures | PARTIAL | syntax and layout denial fixes, native de9c945 PASS; latest full push/PR pending |
| B native shell parity | PASS | scoped host fixture; actual commands, job control and exit, no command allowlist |
| C host environment | PARTIAL | filtered host PATH/account env and desktop variables tests; physical session/login differences |
| D default/profile | PARTIAL | account shell, persisted selection, Bash/Zsh/Fish qualified; physical user configs/login modes |
| E sudo | PARTIAL | actual noninteractive and elevated Ctrl+C PASS; password-auth/denied policy and further lifecycle pending |
| F package managers | PASS | disposable apt install/host DB and external executable; apt/dpkg/npm queries; optional managers availability differs |
| G developer tools | PARTIAL | Python/Node/Git actual runs; other tool presence not runtime parity |
| H virtual env | PARTIAL | manual activation PASS, explicit custom path/identity backend PASS; actual custom venv and full GUI path qualification separate |
| I interactive tools | PARTIAL | nano/vim/top/less and REPL pass at PTY/backend; complete display/key/mouse/tmux/htop not tested |
| J keyboard/clipboard | PARTIAL | job/signal and scoped UI input; full clipboard/large paste/key matrix outstanding |
| K workspace | PARTIAL | actual horizontal/vertical live split, pointer resize, move, maximize/restore and native transfer PASS; nested orientations and console coexistence absent |
| L state continuity | PARTIAL | stable PID and bounded ANSI replay; full alternate screen/cursor/selection/typed input restoration not guaranteed |
| M filesystem distinction | PASS | native shell outside root and controlled explorer rejection/identity tests |
| N security | PARTIAL | trusted renderer/focus/sender boundaries and guest denial; independent review and full negative matrix pending |
| O abnormal lifecycle | PARTIAL | unconfirmed helper loss, bounded cleanup and ordinary processes PASS; elevated close/helper loss tests pending; deliberate daemonization limitation |
| P Phase 12.1 preservation | PASS | scoped seven native stages and backend watcher/conflict/editor/exec regression, repeated watcher cycles separately |
| Q performance/stability | PARTIAL | actual full tree metrics, earlier two-core browser stability; latest native affinity and longer workloads pending; 8GB physical untested |
| R Linux/platform | PARTIAL | hosted Linux x64 X11; physical Kali/Wayland pending, macOS/Windows deferred, no platform claim |
| S packaging | PARTIAL | earlier extracted AppImage actual host PTY and retrieved bytes PASS; final unpacked/extracted qualification and physical FUSE pending |
| T end-to-end | PARTIAL | scoped backend host fixture and Electron desktop PASS; complete physical/package/interactive GUI evidence separate |
| U automated qualification | PARTIAL | native de9c945 and earlier full CI PASS; exact final head checks pending |
| V SDK separation | PASS | no transport or SDK changes, design readiness only |

Physical Kali, password-protected sudo, independent security/accessibility, license/legal/naming/provenance and repository integration authorization remain explicit release blockers. Camera/microphone/geolocation deferrals remain in effect, production disabled. Future platform abstraction should keep Linux PTY, macOS PTY and Windows ConPTY/PowerShell/CMD/WSL backends behind native terminal lifecycle/transport only; no premature implementation. Phase 13 is the authenticated browser automation protocol, not generic shell access or SDK publication.

References: [VS Code terminal basics](https://code.visualstudio.com/docs/terminal/basics), [profiles](https://code.visualstudio.com/docs/terminal/profiles), [advanced](https://code.visualstudio.com/docs/terminal/advanced), [node-pty](https://github.com/microsoft/node-pty), [xterm.js 6](https://xtermjs.org/docs/), [Python pty](https://docs.python.org/3/library/pty.html), [termios](https://docs.python.org/3/library/termios.html), [venv](https://docs.python.org/3/library/venv.html), [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [Kali documentation](https://www.kali.org/docs/), [sudo documentation](https://www.sudo.ws/docs/). Use OS version-specific documentation; sudo site could not be accessed via web retrieval in this session.

## Exact Phase 12.2 closure checkpoint

12175a6a1adfd96a43c88cde6263c1a793ac1533: [push](https://github.com/0xBokare/zero-brouser/actions/runs/50057918934), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/50057927251), [native](https://github.com/0xBokare/zero-brouser/actions/runs/50057918836) and documentation checks passed. 216/218 main tests (2 skipped), 20/20 native backend and 7/7 native desktop. Disposable password authentication proved wrong-password rejection, cancel status 1, successful UID 0/status 0 and denied account status 1, no credential echo. Actual host package install passed. Retrieved AppImage SHA-256 4b0b3c1c09c17ba432c3cebe5094666b8e740bbdff71931d755c158cd19459d6. Physical Kali, FUSE, Wayland, independent review and release authorization remain pending. Earlier status records describe historical checkpoints.

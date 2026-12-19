# Bowl

<p align="center"><img src="docs/branding/approved-logo.svg" alt="Bowl overhead symbol and wordmark" width="280"></p>

**A browser with a built-in terminal.** Bowl is a programmable Chromium browser that combines everyday browsing with semantic automation, data extraction, developer tooling and security investigation.

**Browse. Script. Automate. Investigate.**
[Automation Studio](docs/automation-studio.md) edits reviewed workflow v2 programs as connected blocks or JSON. See [qualification scope](docs/phase17-acceptance.md).


[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE) ![Linux x64](https://img.shields.io/badge/platform-Linux%20x64-lightgrey) ![Version 0.0.1](https://img.shields.io/badge/version-0.0.1-lightgrey) ![Internal development](https://img.shields.io/badge/status-internal%20development-orange)

[Documentation](docs/README.md) · [Install](docs/getting-started/installation.md) · [Quick start](docs/getting-started/quick-start.md) · [Commands](docs/reference/terminal-commands.md) · [Architecture](docs/developer-guide/architecture.md) · [Security](SECURITY.md)

## Overview

Use a browser and a command-driven workspace in the same application: inspect a page's semantic elements, interact with reviewed targets, extract bounded datasets, inspect network metadata and run declarative workflows or local extensions. The project is designed for developers, automation learners and authorized security practitioners. It is not a replacement for a general-purpose browser, proxy or penetration-testing suite.

**Development status:** experimental internal candidate, version 0.0.1. No public release has been published. Linux x64 automated qualification exists; physical acceptance, complete accessibility, independent security review, legal and distribution gates remain open. See [current acceptance](docs/release/current-candidate.md) before downloading.

The existing browser/SDK repository URLs intentionally remain unchanged. The [Bowl identity migration](docs/bowl-identity-migration.md) and [future repository rename checklist](docs/repository-rename-checklist.md) explain retained internal identifiers. The current overhead logo supersedes the Phase 14.1 side-view design. Older screenshots and candidate records below are historical evidence, not visual qualification of the overhead symbol. See [Phase 14.2 acceptance](docs/phase14.2-acceptance.md).

## Capabilities

| Workspace | Implemented scope |
|---|---|
| Browser | Tabs, back/forward, history/bookmarks, private browsing, find, native uploads/downloads, limited PDF/media playback, optional root-only session restoration, reviewed print and PDF save |
| Terminal and inspector | `bowl >`, 126 registered command names including disabled script-runtime entries, scoped semantic discovery, supported same-origin frames, reviewed interaction |
| Data | Text/link/image metadata/table extraction, in-memory transforms, producer-owned dataset previews and reviewed CSV/JSON exports |
| Workflows | Strict declarative JSON, bounded execution, parameter review, opt-in manual recorder; no executable JavaScript |
| Network and security | Opt-in redacted network metadata; passive headers/cookies/forms/storage/transport observations; fixed authorized loopback checks |
| Extensions | Six bundled declarative packages, reviewed local JSON installation, explicit capability and execution review |
| Workspaces | Four-edge docking, independent split/tab groups, center tools, native floating and detached views, saved presets and bounded terminal continuity |

Camera, microphone and geolocation are **explicitly deferred** for the first alpha and denied in production. Screen capture and other independent hardware access are denied. PDF/printing support is limited to qualified paths, not complete Chromium/driver parity. See [known limitations](docs/release/known-issues.md).

## Phase 11 development preview

Graphite Dark, single compact terminal header, on-demand search, independent four-edge placement, presets, tabbed split/center groups, native embedded floating panels, detached group windows and bounded normal-tab terminal continuity are implemented on the feature branch. See the documented resource, security and acceptance limits. See [design system](docs/ui-design-system.md), [workspace layout](docs/workspace-layout.md) and [audit](docs/phase-11-ui-audit.md).

## Phase 12 local development preview

The feature branch adds a genuine Linux System Terminal alongside the existing bowl > browser console, multiple local shell/interpreter sessions with horizontal/vertical splits and center placement, a single-folder project workspace, bounded file explorer with recursive filename search and directory-change notifications, CodeMirror source editor with per-file editing state and external conflict handling, explicit local file execution with interpreter/cwd selection, and workspace trust. The Linux PTY backend requires system CPython 3; no native addon or automatic interpreter installation. Local code has normal OS permissions and does not automatically connect to browser tabs. Phase 12.1 hosted native qualification and exact-revision packaging status are tracked in the [acceptance report](docs/phase12-acceptance.md); physical and independent review remain outstanding. The original screenshot gallery remains a historical verified baseline.

[Native terminal](docs/native-terminal.md) · [Project workspace](docs/project-workspace.md) · [Workspace trust](docs/workspace-trust.md) · [SDK roadmap](docs/sdk-roadmap.md) · [Official SDK repository](https://github.com/0xBokare/0xOwl-SDK). The independent SDK has hosted integration qualification; see its rebranding branch.

## Phase 12 native development screenshots

Real native acceptance captures, including the original console, local project workspace, Bash terminal, Python/Node execution and preserved terminal placement. See the [complete Phase 12 gallery](docs/assets/phase12-screenshots/README.md) and [acceptance report](docs/phase12-acceptance.md).

![Browser, project and real Bash terminal](docs/assets/phase12-screenshots/browser-project-terminal.webp)

[Verified packaged AppImage terminal screenshot and logs](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17107958708) · [Unsigned CI AppImage candidate](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17106644336) · [Build verification and limitations](docs/phase12-acceptance.md).

| Native project and Python | Detached native Bash |
|---|---|
| ![Python local script execution](docs/assets/phase12-screenshots/python-execution.webp) | ![Detached terminal](docs/assets/phase12-screenshots/bash-detached.webp) |

## Application screenshots

![Historical 0xOwl Graphite developer layout with native browser, inspector and terminal](docs/assets/screenshots/developer-layout.webp)

*Developer preset — native Chromium page, workspace and compact terminal.*

| Flexible docked groups | Native in-window floating |
|---|---|
| ![Independent left and bottom tool groups](docs/assets/screenshots/split-groups.webp) | ![Floating inspector and terminal over the real browser](docs/assets/screenshots/floating-both.webp) |
| **Terminal and search** | **Detached terminal** |
| ![Compact docked terminal with on-demand search](docs/assets/screenshots/terminal-workspace.webp) | ![Detached native terminal after a running command handoff](docs/assets/screenshots/detached-terminal.webp) |

![Network workspace and terminal in the Security Analyst preset](docs/assets/screenshots/network-monitor.webp)

*Security Analyst preset — network metadata and terminal.*

[Explore the full native screenshot gallery](docs/assets/screenshots/README.md) · [Learn workspace placement](docs/workspace-layout.md). These are historical pre-Bowl Phase 11 native X11 captures from [fully verified revision 7d66014](https://github.com/0xBokare/zero-brouser/actions/runs/50012643786), using synthetic local fixtures. The gallery records image checksums and source provenance.

## Installation

**Phase 11 development build:** [Linux x64 artifact](https://github.com/0xBokare/zero-brouser/actions/runs/50015921773/artifacts/17099286016) from fully qualified code revision `bc71c73bba7e8721b19c4cc5bab273d6203526c3`. [Full CI](https://github.com/0xBokare/zero-brouser/actions/runs/50015921773) and [bounded stability](https://github.com/0xBokare/zero-brouser/actions/runs/50015921862) passed. This is a temporary internal development artifact, not a signed public release or replacement for the separately pinned release-candidate record. Verify the artifact's supplied checksums before launch.

The verified internal Linux x64 package is available as a temporary [GitHub Actions candidate artifact](https://github.com/0xBokare/zero-brouser/actions/runs/49974708861/artifacts/17079813193). GitHub may require sign-in; artifacts expire. Verify the exact digest using [the current candidate record](docs/release/current-candidate.md), then launch as an ordinary non-root user. Do not disable Chromium sandboxing.

For source development, use Node.js 22.13+ (patched Node 22 recommended), npm, a graphical Linux session and Electron system libraries.

```sh
git clone https://github.com/0xBokare/zero-brouser.git
cd zero-brouser
git checkout --detach ec11e0032200b9feca6293342a60f2b48f4881ff
npm ci
npm start
```

See [installation and FUSE troubleshooting](docs/getting-started/installation.md), [system requirements](docs/getting-started/system-requirements.md) and [profile backup](docs/physical-acceptance-phase-10.3.md). Windows/macOS are not qualified.

## Quick start

Open the terminal (Ctrl+backtick or the browser controls), then use the built-in practice page. The displayed prompt is shown for context; type only the command after it.

```text
bowl > demo open
bowl > help "page scan"
bowl > page scan 100
bowl > element list 0 10
bowl > extract table
bowl > dataset view 0 20
```

Inspect a returned reference using `element info` followed by that reference. Review the data and explicitly select a save destination if you run `export csv`. Close the terminal with its header control. See [first-use guide](docs/getting-started/quick-start.md) and [command reference](docs/reference/terminal-commands.md).

## Architecture

```mermaid
flowchart LR
  subgraph Local["Trusted local application"]
    UI["React chrome / tools"] --> P["Restricted preload"]
    P --> I["Sender/frame + schema checked IPC"]
    I --> M["Electron main / registry / executor"]
    M --> A["Scoped discovery and approval"]
    M --> D["Workflows, datasets, network, security, extensions"]
    M --> S["Local profile stores"]
  end
  subgraph Remote["Untrusted content"]
    G["Sandboxed Chromium WebContentsView"]
  end
  A -->|"Fixed native / CDP operations"| G
  G -->|"Bounded observations"| A
```

Remote pages do not receive the privileged preload or a raw CDP/IPC bridge. [Architecture and lifecycle](docs/developer-guide/architecture.md) · [Source map](docs/developer-guide/source-code-map.md) · [Engineering diagrams](docs/developer-guide/diagrams.md).

## Security and privacy

Chromium sandboxing, context isolation, restricted local IPC, exact origin/document checks, native approval and declarative capability enforcement are core boundaries. Private tabs use separate nonpersistent partitions, but downloads/printed files may remain on disk; local profile data is not encrypted. Approval and cancellation do not guarantee page semantics or reverse dispatched effects. Treat extracted content as sensitive. No independent certification or claim of complete security.

[Security policy](SECURITY.md) · [Threat model](docs/security/threat-model.md) · [Permissions](docs/security/permissions.md) · [Internal review](docs/security-review-phase-10.3.md).

## Technology stack

| Technology | Responsibility |
|---|---|
| Electron 45.8.0 / Chromium 156.0.8078.149 | Native windows, guest browser surfaces, printing and browser APIs |
| Node.js | Main-process services, persistence, packaging and tests; embedded runtime 24.24.0 |
| React / TypeScript / Vite | Typed local renderer and production bundle |
| Tailwind CSS / xterm.js | UI styling and terminal interaction |
| Zod | Runtime schema validation |
| node:test / GitHub Actions | Automated regression and Linux packaging qualification |

## Documentation

| Start using Bowl | Develop and review |
|---|---|
| [Installation](docs/getting-started/installation.md) | [Development setup](docs/developer-guide/development-setup.md) |
| [Browser interface](docs/user-guide/browser-interface.md) | [Architecture](docs/developer-guide/architecture.md) |
| [Terminal](docs/user-guide/terminal.md) | [Browser engine](docs/developer-guide/browser-engine.md) |
| [Automation](docs/user-guide/automation.md) | [IPC architecture](docs/developer-guide/ipc-architecture.md) |
| [Workflows](docs/user-guide/workflows.md) | [Workflow engine](docs/developer-guide/workflow-engine.md) |
| [Data extraction](docs/user-guide/data-extraction.md) | [Extension development](docs/developer-guide/extension-development.md) |
| [Network inspection](docs/network-inspector.md) | [Testing](docs/developer-guide/testing.md) |
| [Security workspace](docs/security/security-workspace.md) | [Threat model](docs/security/threat-model.md) |
| [Privacy](docs/user-guide/privacy.md) | [Release readiness](docs/release/release-readiness.md) |
| [Troubleshooting](docs/troubleshooting.md) | [Known issues](docs/release/known-issues.md) |

[Full documentation index](docs/README.md).

## Development

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run test:desktop
npm run test:phase8
npm run test:browser
npm run benchmark
npm run stability
npm run build
npm run package:linux
```

Native tests require a graphical session or Xvfb with a window manager, isolated fixtures and supporting Linux tools. See [developer setup](docs/developer-guide/development-setup.md) and [testing](docs/developer-guide/testing.md) before running them.

## Roadmap and contribution

Core browser, automation, declarative workflow and local extension functionality are implemented. Current work is release qualification and documentation. Executable scripting, AI integrations, marketplace and additional OS support are future work. See [roadmap](ROADMAP.md), [changelog](CHANGELOG.md), [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md) and [issue reporting](https://github.com/0xBokare/zero-brouser/issues).

## License and author

MIT project license: [LICENSE](LICENSE). Distributed third-party components have their own notices and obligations; [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) identifies outstanding reconciliation.

Developed by **0xBokare** · [GitHub](https://github.com/0xBokare) · [LinkedIn](https://www.linkedin.com/in/0xBokare/).

Repository name remains `zero-brouser` until separately authorized and cleared. [Historical README at Phase 10.3](https://github.com/0xBokare/zero-brouser/blob/ec11e0032200b9feca6293342a60f2b48f4881ff/README.md).

### Phase 12.2 native host terminal qualification

System Terminal is the real Linux shell, not the Bowl Console command interpreter. It supports normal host filesystem access, installed tools, manual virtual environments and ordinary sudo/package-manager commands under OS permissions. No command-name whitelist, automatic installations, application-owned elevation or browser SDK credentials. Choose the default account shell or a preferred profile; the explicit mode/profile preference is remembered without starting a process automatically. Run File also accepts an explicitly authorized absolute interpreter path. See [Kali terminal quick start](docs/native-terminal.md), [Phase 12.2 evidence and limitations](docs/phase12-acceptance.md), and [physical checklist](docs/maintainer/physical-testing.md).

## Experimental local automation (Phase 13)

Opt-in authenticated Linux Unix socket with explicit pairing and reviewed operations. [User guide](docs/automation-server.md) · [Protocol v1](protocol/specification.md) · [Acceptance](docs/phase13-acceptance.md). The independent [Bowl SDK](https://github.com/0xBokare/0xOwl-SDK) supports local Python and Node.js installation. See [Phase 14.3 qualification](docs/phase14.3-acceptance.md) and [event semantics](docs/automation-events.md).

## Phase 13.1 — SDK handoff

Experimental local protocol now has a generated input/result/event/error contract, method matrix and conformance fixtures. See [SDK handoff](docs/sdk-handoff-phase14.md) and [exact-revision acceptance](docs/phase13-acceptance.md). No published SDK packages or release.

## Reviewed automation preview

Use the [Phase 15 workflow guide](docs/phase15-acceptance.md) for scoped locators, conditions, bounded programs and the checkpoint debugger. This development branch requires explicit user review.

See [DOM inspection and optional SDK grants](docs/phase16-acceptance.md) for the Phase 16 candidate.

Phase 16.1 adds a trusted picker tooltip, computed accessibility fields, incremental branches, direct workflow insertion and confirmed structured exports. See [Inspector usage and limits](docs/phase16-acceptance.md#phase-161-candidate).

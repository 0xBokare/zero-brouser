# 0xOwl

<p align="center"><img src="docs/branding/approved-logo.svg" alt="0xOwl approved owl mark and wordmark" width="280"></p>

0xOwl is a terminal-first programmable Chromium browser that combines everyday browsing with semantic automation, data extraction, developer tooling and security investigation.

**Browse. Script. Automate. Investigate.**

[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE) ![Linux x64](https://img.shields.io/badge/platform-Linux%20x64-lightgrey) ![Version 0.0.1](https://img.shields.io/badge/version-0.0.1-lightgrey) ![Internal development](https://img.shields.io/badge/status-internal%20development-orange)

[Documentation](docs/README.md) · [Install](docs/getting-started/installation.md) · [Quick start](docs/getting-started/quick-start.md) · [Commands](docs/reference/terminal-commands.md) · [Architecture](docs/developer-guide/architecture.md) · [Security](SECURITY.md)

## Overview

Use a browser and a command-driven workspace in the same application: inspect a page's semantic elements, interact with reviewed targets, extract bounded datasets, inspect network metadata and run declarative workflows or local extensions. The project is designed for developers, automation learners and authorized security practitioners. It is not a replacement for a general-purpose browser, proxy or penetration-testing suite.

**Development status:** experimental internal candidate, version 0.0.1. No public release has been published. Linux x64 automated qualification exists; physical acceptance, complete accessibility, independent security review, legal and distribution gates remain open. See [current acceptance](docs/release/current-candidate.md) before downloading.

## Capabilities

| Workspace | Implemented scope |
|---|---|
| Browser | Tabs, back/forward, history/bookmarks, private browsing, find, native uploads/downloads, limited PDF/media playback, optional root-only session restoration, reviewed print and PDF save |
| Terminal and inspector | `0xO >`, 126 registered command names including disabled script-runtime entries, scoped semantic discovery, supported same-origin frames, reviewed interaction |
| Data | Text/link/image metadata/table extraction, in-memory transforms, producer-owned dataset previews and reviewed CSV/JSON exports |
| Workflows | Strict declarative JSON, bounded execution, parameter review, opt-in manual recorder; no executable JavaScript |
| Network and security | Opt-in redacted network metadata; passive headers/cookies/forms/storage/transport observations; fixed authorized loopback checks |
| Extensions | Six bundled declarative packages, reviewed local JSON installation, explicit capability and execution review |
| Workspaces | Browser-first layout, docked/floating inspector and terminal, developer panels, settings and library |

Camera, microphone and geolocation are **explicitly deferred** for the first alpha and denied in production. Screen capture and other independent hardware access are denied. PDF/printing support is limited to qualified paths, not complete Chromium/driver parity. See [known limitations](docs/release/known-issues.md).

## Application screenshots

![Browser-only native view with a synthetic local registration page](docs/assets/screenshots/browser-overview.webp)

*Browser-only interface, captured in native CI using the local fixture.*

| Terminal | Developer inspector |
|---|---|
| ![Docked terminal with the 0xO prompt](docs/assets/screenshots/terminal-workspace.webp) | ![Docked tag-only DOM inspector](docs/assets/screenshots/element-inspector.webp) |

![Redacted Network Inspector and integrated terminal](docs/assets/screenshots/network-monitor.webp)

*Network workspace, synthetic loopback capture. [Full gallery](docs/assets/screenshots/README.md) includes security, workflows, datasets and extensions, with source revision and image checksums. These are genuine native captures, not mockups.*

## Installation

The verified internal Linux x64 package is available as a temporary [GitHub Actions candidate artifact](https://github.com/0xBokare/zero-brouser/actions/runs/49966126940/artifacts/17077090286). GitHub may require sign-in; artifacts expire. Verify the exact digest using [the current candidate record](docs/release/current-candidate.md), then launch as an ordinary non-root user. Do not disable Chromium sandboxing.

For source development, use Node.js 22.13+ (patched Node 22 recommended), npm, a graphical Linux session and Electron system libraries.

```sh
git clone https://github.com/0xBokare/zero-brouser.git
cd zero-brouser
git checkout --detach f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9
npm ci
npm start
```

See [installation and FUSE troubleshooting](docs/getting-started/installation.md), [system requirements](docs/getting-started/system-requirements.md) and [profile backup](docs/physical-acceptance-phase-10.3.md). Windows/macOS are not qualified.

## Quick start

Open the terminal (Ctrl+backtick or the browser controls), then use the built-in practice page. The displayed prompt is shown for context; type only the command after it.

```text
0xO > demo open
0xO > help "page scan"
0xO > page scan 100
0xO > element list 0 10
0xO > extract table
0xO > dataset view 0 20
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

| Start using 0xOwl | Develop and review |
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

Repository name remains `zero-brouser` until separately authorized and cleared. [Historical README at Phase 10.3](https://github.com/0xBokare/zero-brouser/blob/f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9/README.md).

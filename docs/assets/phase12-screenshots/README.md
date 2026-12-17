# Phase 12 native screenshot evidence

All images below are captures of the actual Linux Electron application running the synthetic local project, not mockups. Source revision `c9a4d05d47e83154914e5b65e65c964d63dc67a7`, [native acceptance run](https://github.com/0xBokare/zero-brouser/actions/runs/50037773582), [original artifact](https://github.com/0xBokare/zero-brouser/actions/runs/50037773582/artifacts/17106763794), [review workflow](https://github.com/0xBokare/zero-brouser/actions/runs/50038195454). The gallery excludes two blank captures and deduplicates the Node REPL/session image. WebP previews are cropped to nonblack screen bounds and hash-verified; originals remain in the artifact.

## Real Bash shell, bottom dock

![Real Bash shell, bottom dock](bash-bottom.webp)

## Native terminal docked on the right

![Native terminal docked on the right](bash-right.webp)

## Floating terminal in the browser window

![Floating terminal in the browser window](bash-overlay.webp)

## Detached terminal window

![Detached terminal window](bash-detached.webp)

## Original browser console

![Original browser console](browser-console.webp)

## Browser, local project and running terminal together

![Browser, local project and running terminal together](browser-project-terminal.webp)

## Native project folder picker

![Native project folder picker](folder-dialog.webp)

## JavaScript execution and exit status

![JavaScript execution and exit status](javascript-execution.webp)

## Code editor and multiple file tabs

![Code editor and multiple file tabs](multiple-editor-tabs.webp)

## Native terminal session selector and Node REPL

![Native terminal session selector and Node REPL](multiple-sessions.webp)

## Explicit JavaScript execution confirmation

![Explicit JavaScript execution confirmation](node-run-dialog.webp)

## Browser console and system terminal selector

![Browser console and system terminal selector](profile-selector.webp)

## Trusted project workspace and file editor

![Trusted project workspace and file editor](project-trusted.webp)

## Python execution and exit status

![Python execution and exit status](python-execution.webp)

## Interactive Python interpreter

![Interactive Python interpreter](python-repl.webp)

## Explicit Python execution confirmation

![Explicit Python execution confirmation](python-run-dialog.webp)

## Bash script execution

![Bash script execution](shell-execution.webp)

## Native workspace trust confirmation

![Native workspace trust confirmation](trust-dialog.webp)

## Packaged AppImage terminal

[Actual packaged execution screenshot and diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/50037773584/artifacts/17107958708) — `phase12-packaged-terminal.png`, from successful extracted AppImage UI smoke test at c9a4d05. The Bash command produced the verified proof file and printed `PHASE12_PACKAGED_OK`. The original PNG is available in the artifact, not a development-build mockup. See the [acceptance report](../../phase12-acceptance.md) for build SHA-256.

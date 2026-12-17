# Native system terminal

0xOwl has two distinct terminal modes. The 0xOwl Console retains the `0xO >` prompt and reviewed browser commands. System Terminal is a real Linux controlling PTY, owned by the main process and driven by an xterm.js view. It is not a browser automation interface.

## Requirements and first use

Linux x64, non-root desktop session, system `/usr/bin/python3` (CPython 3 with Unix PTY support), /proc mounted, an installed shell and ordinary OS permissions. Node.js and additional shells are optional, separately installed by the user. Open the terminal with the existing browser control or Ctrl+backtick, choose System Terminal, choose a detected shell/interpreter, then New session. With no project, initial execution asks for native consent. With a project open, trust is required before creation. No package or interpreter installs itself.

The shell prompt, startup files, pipes, redirection, job control, variables and command syntax are the actual host shell. For example, type `pwd`, `ls -la`, `git status`, `python3 main.py` or `node main.mjs` in a Bash session, if the respective tools are installed. Native Ctrl+C interrupts the foreground process; Ctrl+Shift+C/V explicitly copy/paste; Ctrl+Shift+F opens output search. Terminal responses are not browser commands.

## Sessions and placement

Up to six simultaneous sessions, stable UUIDs, named selection, rename, exit status, explicit restart, stop, close and interrupt. Main-process ownership survives hiding, four-edge docking, overlay and detached-window transitions without restarting processes. Closing the visual terminal hides its view; Close session terminates that session. Project close/switch/revocation and app shutdown close application-owned sessions. A deliberately detached process, daemon or separate OS session can outlive its parent; no containment claim.

Output retention is memory-only, bounded to 262,144 UTF-16 code units per session and 2,000 xterm scrollback lines; old output may be discarded. Output notifications are coalesced. Restore replays bounded ANSI output, not a byte-perfect terminal emulator snapshot or alternate-screen state. No commands/sessions are automatically restored after app restart. Phase 12.1 adds center placement and simultaneous native session groups. Create another session in the current group, select the session to move, then Split horizontal (side by side) or Split vertical (stacked). The group direction is shared across the workspace; nested mixed-axis splits are not supported. Select a group/session to focus, use its range control or separator (keyboard/pointer) to resize, move the selected session to another group, or maximize/restore a group. Empty groups collapse; moving does not restart its PTY. Stop process retains exited output. The browser console is still a separate selectable mode, not a concurrent native group. Center mode occupies the page area and hides the guest; edge and external placement remain available.

The Linux PTY helper uses CPython forkpty and TIOCSWINSZ rather than a node-pty addon. The helper is unpacked from ASAR and must be installed intact. OSC and DCS/APC/PM/SOS control strings are filtered; hyperlink/clipboard control sequences do not execute application actions. User copy/paste remains explicitly focused. Local processes are not OS-sandboxed. See [trust](workspace-trust.md), [architecture decision](adr-0002-native-terminal-trust-boundary.md), and [profiles](terminal-profiles.md).

## Phase 12.2 — Kali Linux terminal quick start

Run the verified Linux AppImage as an ordinary non-root desktop user. Use the terminal control, select System Terminal, select Default shell (or an installed Bash, Zsh, Fish, Python or Node profile), then New session. Explicitly selected terminal mode and preferred profile are remembered in the application profile; reopening does not execute a command or start a shell automatically. The first home terminal requires native consent, and a project terminal requires workspace trust. The real host shell owns its prompt, startup files, aliases, functions and history. Shells run interactively without an added login flag; login-only startup files may differ from a login terminal. No shell configuration is edited.

In the System Terminal (not the 0xOwl Console), manually try:

```bash
pwd
ls -la
id -u
test -t 0 && echo controlling-tty
printf '%s\n' "$SHELL" "$HOME" "$PATH"
cd /tmp
cd ~
git --version
python3 --version
node --version
apt --version
dpkg --print-architecture
```

The terminal is not limited to the project root; ordinary OS permissions apply. The application-owned explorer remains root-scoped. The launcher does not prepend bundled tools to PATH; native sessions preserve absolute host PATH entries while excluding packaged directories and empty/relative entries, then add standard host directories. HOME/USER/LOGNAME/SHELL use the OS account; TERM=xterm-256color and COLORTERM=truecolor describe the terminal. Locale, XDG, display and SSH-agent variables are preserved when supplied. Electron/Chromium/AppImage variables, loader injection and selected Node/Python/shell injection variables are deliberately removed; the Python helper also uses isolated mode. User startup files and manually activated environments can configure subsequent shell commands normally. This is not a complete login-environment reconstruction or general secret scanner; user-supplied environment credentials may exist in the user's own shell. No browser credentials are supplied.

If you intentionally want to change the host package database, use normal system sudo, not a root-launched browser. For example, on a reviewed disposable Kali VM:

```bash
sudo -v
sudo apt update
sudo apt install tree
tree --version
dpkg-query -W tree
```

These are optional commands you choose to execute, not an application startup action. Authentication belongs to the OS. The terminal does not collect passwords or persist input; the TTY controls echo. A normal shell's own history policies still apply. The hosted test exercised actual noninteractive sudo, installed GNU hello into a disposable runner and verified the host package database/external binary; it did not test a password-protected sudo policy. Do not change sudoers or disable authentication.

In a disposable project use the normal Python environment commands, if installed:

```bash
python3 -m venv .venv
source .venv/bin/activate
python --version
python -m pip --version
deactivate
```

For Fish use its activation script. No system Python packaging policy is changed. Use Ctrl+C, Ctrl+D, Ctrl+Z, Ctrl+L, shell completion and normal shell navigation; Ctrl+Shift+C/V copy/paste, Ctrl+Shift+F searches output. Large pastes are bounded, chunked and may be rejected; review multiline commands before pasting. If focus changes mid-queue, check the command before retrying. Output-control strings with privileged effects remain filtered (some advanced terminal extensions may not work). No unrestricted DCS/OSC callback is added.

Cleanup is best effort under normal account permissions. A helper disconnect or surviving observed descendant marks cleanup unconfirmed; restart is blocked and explicit dismissal warns that it does not terminate processes. Inspect surviving processes from an external system terminal or process monitor. Do not launch the browser as root to resolve this. Detached/reparented or inaccessible processes can escape observation. See the exact revision [qualification](phase12-acceptance.md).

# Terminal profiles

Use the Terminal profile selector to switch between the browser-only 0xOwl Console and System Terminal. The system mode has a separate selector for new sessions.

| Profile | Actual execution |
|---|---|
| 0xOwl Console | Existing registered browser command interpreter, `0xO >` |
| Default shell | Configured login shell from OS user record |
| Bash | Installed Bash, genuine interactive TTY |
| Zsh | Installed Zsh, genuine interactive TTY |
| Fish | Installed Fish, genuine interactive TTY |
| Python 3 | Installed CPython, interactive interpreter |
| Node.js | Installed Node, interactive interpreter |

Linux detection uses fixed trusted system locations (including /usr/local/bin fallbacks for supported interpreters) and the configured absolute shell path; it does not run project-controlled PATH resolution. Missing profiles are disabled. Install missing optional interpreters through your distribution or ordinary trusted development tooling, not through 0xOwl automatic installation. Version managers and virtual environments may be activated manually inside a trusted shell; app-managed profile discovery does not enumerate them. A custom absolute executable can be explicitly selected for Run File. Interpreter startup behavior belongs to the host. No browser connection or SDK credentials are provided.

The dedicated Phase 12 native workflow explicitly installs Zsh and Fish and requires default/Zsh/Fish detection before exercising their real interactive PTYs, cwd, resize and nonzero exit tests. This does not change the configured login shell or install packages on user devices. Qualification is revision-specific.

At `80dc95a`, [hosted native qualification](https://github.com/0xBokare/zero-brouser/actions/runs/50048163347) passed the actual installed default, Bash, Zsh, Fish, Python and Node profile coverage. Zsh tests use an isolated temporary configuration to bypass first-use prompts; actual user startup files and default shell are not changed. Host-specific shell prompts or completion security questions are normal interactive behavior.

## Phase 12.2 preference and startup behavior

Default shell is read from the OS account, not a fabricated Bash prompt. The System Terminal selector remembers the explicit preferred profile and mode using a small bounded application-profile preference; no command, output or project trust is persisted there. Unavailable profiles remain disabled and no package is installed. Shells start interactively without an added login flag, so normal shell startup behavior is preserved rather than executing shell startup files to discover environment before consent. Bash/Zsh/Fish are qualified on hosted Linux; actual Kali user config, login-only startup files, alternate shells and version managers require environment-specific verification. Explicit custom Run File interpreters (including a Python venv path) are separate from automatic discovery; see [execution](local-script-execution.md).

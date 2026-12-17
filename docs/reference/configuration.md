# Configuration reference

Use Settings and native layout controls. The authoritative strict settings schema/defaults are [contracts.cjs](../../src/main/ipc/contracts.cjs); storage is [store.cjs](../../src/main/settings/store.cjs). Do not edit live profile files; backup with the app closed.

| Key | Default | Accepted values |
|---|---|---|
| homepage | https://duckduckgo.com/ | HTTP(S), no credentials, max 2048 |
| startupMode | new | new, restore |
| searchEngine | duckduckgo | duckduckgo, google, bing |
| theme | dark | dark, light |
| terminalFontSize | 13 | integer 11–24 |
| inspectorVisible | true | boolean |
| inspectorWidth | 320 | integer 240–600 |
| terminalHeight | 230 | integer 140–600 |
| activityCollapsed | false | boolean |
| rememberHistory | true | boolean |
| onboardingDismissed | false | boolean |
| defaultZoom | 1 | 0.75–2 |

[Layout schema](../../src/main/browser/layout.cjs) independently stores hidden/docked/floating terminal/workspace, side, tool and bounded window geometry. Fresh layout hides both tools. Local files preserve legacy names: zero-settings.json, zero-library.json, zero-layout.json and optional zero-browser-session.json. The profile location is Electron-resolved before visible renaming; do not assume a single fixed directory. Explicit --user-data-dir allows a disposable test profile. [Privacy](../user-guide/privacy.md).

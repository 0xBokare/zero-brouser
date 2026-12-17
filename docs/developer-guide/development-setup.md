# Development setup

Use the verified development base `f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9` and a patched Node 22 with npm on Linux x64. For new contributions create a focused branch from the agreed reviewed base; main is not the full stacked candidate. Do not reset another branch or force-push.

```sh
git clone https://github.com/0xBokare/zero-brouser.git
cd zero-brouser
git checkout --detach f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9
git switch -c docs/my-change
npm ci
npm start
```

`npm start` regenerates the icon and builds the local renderer with Vite, then starts Electron. The production renderer loads a local file, not a Vite development server. Source CJS remains in main/core; TypeScript strict checks apply to renderer/shared code. Use `npm run typecheck`, `npm run lint`, `npm test`. Follow [native testing](testing.md) before native commands. Use disposable profiles and fixtures; never use real secrets or weaken sandboxing.

Keep lockfile changes reviewed, do not run force audit fixes. No generated bundles or installed dependencies in commits. Read [source map](source-code-map.md), [architecture](architecture.md), [contribution guide](../../CONTRIBUTING.md).

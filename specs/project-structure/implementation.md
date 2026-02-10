# Project Structure – Implementation Contract

Bootstrap implementation (Item 1) implements the layout and tooling from [../project-structure.md](../project-structure.md).

## Implemented

- **Root**: `package.json` (name: silmari-coworker), `.eslintrc.js`, `.prettierrc`, `jest.config.js`, `.gitignore`.
- **src/main/**: `index.js` (single-instance lock, createMainWindow with contextIsolation, no nodeIntegration, preload), `__tests__/index.test.js`.
- **src/renderer/**: `index.html` (minimal).
- **src/preload/**: `preload.js` (contextBridge.exposeInMainWorld for claudeAPI, configAPI, systemAPI – empty objects for now).
- **src/bridge-server/**: `index.js` (placeholder).
- **src/common/**: `constants.js`, `errors.js`, `events.js`, `protocols.js`, `validators.js` (empty exports).
- **scripts/**: `setup-wsl-environment.sh` (placeholder).
- **assets/icons/**, **assets/images/**, **build/**, **e2e/**, **tests/integration/**, **tests/fixtures/**, **tests/mocks/**: directories created (with .gitkeep where needed).

## Scripts

- `npm run start` – Electron launch (main: src/main/index.js).
- `npm run lint`, `npm test` – pass. Jest env added to ESLint for `describe`/`it`/`expect`.

## Why

Tests and lint are part of the bootstrap so every later change can be validated. Single entry point and preload shape match application-lifecycle and security specs so item 2+ can add config, IPC, and first-run flow without restructuring.

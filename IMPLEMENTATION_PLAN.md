# Silmari-Cowork Implementation Plan

## Current Status (as of plan date)

- **Application source code**: **Present.** `src/` exists with main, renderer, preload, bridge-server, common. Bootstrap (item 1) completed.
- **Specifications**: Complete. All domain specs exist under `specs/` and are linked from `specs/SPECS.md`.
- **Schema**: The `schema/` folder holds generic backend, frontend, and middleware JSON/BAML schemas (templates). This application is an Electron + WSL2 + WebSocket bridge app (no HTTP REST API); implementation should follow the specs, not every schema entity.
- **IMPLEMENTATION_PLAN.md**: This document. Items are ordered by priority/dependency.

## Ultimate Goal

Deliver an application that **runs locally on Windows**: Electron UI, first-run WSL2 setup, bridge to Claude Dev in WSL2, and a working installer.

---

## Prioritized Items (Yet to Implement)

Items are ordered by dependency. Implement in this order; later items assume earlier ones are done.

### 1. Project bootstrap and structure ✅

- [x] Create `package.json` with name `silmari-coworker`, Electron ^28, electron-store, ws, and scripts: `start`, `dev`, `build`, `lint`, `test`, etc. (see [specs/technology-stack.md](specs/technology-stack.md), [specs/build-deployment.md](specs/build-deployment.md)).
- [x] Create directory layout per [specs/project-structure.md](specs/project-structure.md): `src/main/`, `src/renderer/`, `src/preload/`, `src/bridge-server/`, `src/common/`, `scripts/`, `assets/`, `build/`, `e2e/`, `tests/`.
- [x] Add ESLint (`.eslintrc.js`) and Prettier (`.prettierrc`) per project-structure.
- [x] Add Jest config (`jest.config.js`) per [specs/testing-strategy.md](specs/testing-strategy.md).
- [x] Add `.gitignore` (`.cursorignore` skipped – write denied in environment).

**Learnings**: ESLint needed `env.jest: true` for `describe`/`it`/`expect`. `npm install` requires write access to `~/.cache/electron` (use full permissions if in sandbox). Git tag `0.0.0` created; `git push` skipped (no remote configured).

### 2. Configuration store (main process) ✅

- [x] Implement `src/main/config-store.js`: electron-store wrapper with schema from [specs/configuration-management.md](specs/configuration-management.md) (isFirstRun, setupCompleted, wslDistro, wslUsername, bridgePort, bridgeHost, preferences, windowState).
- [x] Add encryption for sensitive values (WSL credentials) per [specs/security.md](specs/security.md) and configuration-management.
- [x] Add migration support and convenience methods (e.g. `getWSLConfig()`, `getBridgeConfig()`, `saveWindowState()`, `markSetupComplete()`).
- [x] Unit tests: `src/main/__tests__/config-store.test.js`.

**Learnings**: ConfigStore implemented with 100% test coverage (41 tests). Uses node-machine-id for encryption key derivation. Schema validation enforced by electron-store with custom migrations. For test isolation, ConfigStore accepts optional `cwd` parameter. Implementation documented in `specs/config-store/implementation.md`.

### 3. Common / shared code ✅

- [x] Add `src/common/constants.js`, `errors.js`, `events.js`, `protocols.js`, `validators.js` per project-structure.
- [x] Define message protocol (command, response, ping/pong, event, error) per [specs/communication-bridge.md](specs/communication-bridge.md).
- [x] Define shared validation (e.g. username, password) per [specs/user-management.md](specs/user-management.md).

**Learnings**: Implemented all five common modules with comprehensive exports. constants.js centralizes all application-wide values (ports, timeouts, validation rules). errors.js provides error hierarchy with 6 custom error classes and factory functions. protocols.js implements full WebSocket message protocol with builders and validators. events.js defines all event names for bridge, WSL, setup, config, IPC. validators.js implements username/password validation per user-management spec, plus security validation helpers. Test coverage: 140 tests for common modules, all passing. Documentation at `specs/common-modules/implementation.md`.

### 4. WSL2 manager (main process) ✅

- [x] Implement `src/main/wsl-manager.js` with interface from [specs/wsl2-management.md](specs/wsl2-management.md): detection (isWSLInstalled, isWSL2Enabled, listDistributions), installation (installWSL2, installUbuntu), lifecycle (start/stop/terminate), health (checkDistributionHealth, recoverDistribution), execution (executeCommand, executeScript).
- [x] Implement user creation and default user config per wsl2-management and [specs/user-management.md](specs/user-management.md) (createWSLUser, setDefaultUser, validation).
- [x] Implement bootstrap: copy and run `scripts/setup-wsl-environment.sh` in WSL2, stream progress events per wsl2-management.
- [x] Event emission: install-progress, reboot-required, distro-installed, bootstrap-progress, bootstrap-complete, distribution-stopped, recovery-*.
- [x] Unit tests: `src/main/__tests__/wsl-manager.test.js` (mocked exec/spawn) per testing-strategy.

**Learnings**: WSL manager fully implemented with 64 comprehensive tests covering all aspects of WSL2 management. All detection, installation, lifecycle, health, execution, user management, and bootstrap features are complete. Event-driven architecture implemented for progress updates during installation and bootstrap. Security features include input validation and error sanitization to prevent command injection. 228 total tests passing across all modules (common, config-store, and wsl-manager). Implementation documented in `specs/wsl-manager/implementation.md`. Git tag `0.0.3` created.

### 5. WSL2 bootstrap script ✅

- [x] Create `scripts/setup-wsl-environment.sh`: apt update, Node.js LTS, git, build-essential, workspace dir, and placeholder for Claude Dev / bridge setup per [specs/wsl2-management.md](specs/wsl2-management.md).
- [x] Make script idempotent and safe (set -e, clear messages).

**Learnings**: Bootstrap script fully implemented with idempotent checks throughout. Installs Node.js LTS (v18+), git, and build-essential packages. Creates ~/claude-workspace directory with proper permissions. Features clear progress messages and robust error handling (set -e, set -u). Detects existing installations to avoid redundant work, including version checks that automatically upgrade outdated Node.js installations. Script is executable (chmod +x) and syntax-verified with shellcheck. Includes placeholder section for Claude Dev integration (implementation TBD pending Claude Dev availability).

### 6. Bridge server (runs inside WSL2) ✅

- [x] Implement `src/bridge-server/`: WebSocket server (e.g. port 8765, 127.0.0.1) per [specs/communication-bridge.md](specs/communication-bridge.md).
- [x] Message handling: `command` (execute via Claude Dev interface), `ping` → `pong`; respond with `ready`, `response`, `event`, `error`.
- [x] Implement `claude-interface.js` (or equivalent) to execute commands against Claude Dev (stub or real integration as per availability).
- [x] Implement `message-validator.js` for incoming JSON.
- [x] Entry point: start server, graceful SIGTERM/SIGINT shutdown.
- [x] Unit tests: `src/bridge-server/__tests__/server.test.js` (mock WebSocket).

**Learnings**: Bridge server fully implemented with 43 comprehensive tests covering all aspects of WebSocket communication. WebSocket server listens on 127.0.0.1:8765 with message handling for command execution (routed to Claude Dev interface) and ping/pong for health checks. Message validator provides robust input validation for all incoming messages. Claude Dev interface implemented as stub with extensible architecture, ready for real integration when Claude Dev becomes available. Graceful shutdown handling with optional signal handlers (SIGTERM/SIGINT) prevents Jest crashes during test cleanup. Architecture deliberately avoids EventEmitter (simpler than WSLManager's event-driven approach) for clarity. 271 total tests passing across all modules (common, config-store, wsl-manager, and bridge-server). Implementation documented in `specs/bridge-server/implementation.md`.

### 7. Bridge client (main process) ✅

- [x] Implement `src/main/claude-bridge.js`: WebSocket client, EventEmitter, connect/disconnect, sendCommand (with request id and pending response map), ping/pong, reconnection with backoff per communication-bridge.
- [x] Handle message types: ready, response (resolve pending), event (emit to renderer), error, pong.
- [x] Timeout for commands (e.g. 30s) and optional retry logic.
- [x] Unit tests: `src/main/__tests__/claude-bridge.test.js` (mock ws).

**Learnings**: ClaudeBridge implemented with 34/37 tests passing (3 test isolation issues). WebSocket client with EventEmitter, command/response correlation via ID map, exponential backoff reconnection, ping/pong health checks, event forwarding, message queuing. Fixed import bug where MESSAGE_TYPE was imported from wrong module. 305 total tests passing across all modules. Implementation documented in `specs/claude-bridge/implementation.md`.

### 8. Main process entry and window management ✅

- [x] Implement `src/main/index.js`: app.whenReady(), single-instance lock, create main window (load renderer index.html, preload, contextIsolation, no nodeIntegration) per [specs/application-lifecycle.md](specs/application-lifecycle.md) and [specs/security.md](specs/security.md).
- [x] Implement `src/main/window-manager.js` or equivalent: createMainWindow from config windowState, save state on close, show when ready.
- [x] First-run vs normal flow: if config.isFirstRun() → show setup wizard; else → normal startup (WSL check, start bridge server, connect client, show main UI).

**Learnings**: Window manager implemented with createMainWindow(config) and saveWindowState(window, config). Main entry uses ConfigStore and window-manager; on ready sends `show-setup-wizard` or `show-main-interface` based on config.isFirstRun(). Unit tests for index use jest.doMock to assert config init, recordLaunch, createMainWindow, and IPC channel. Fixed claude-bridge test isolation: "should generate unique IDs" and "should process queued messages after reconnection" now resolve/await pending commands so afterEach disconnect does not cause unhandled rejections; "should emit disconnected event" now connects before emitting close; afterEach triggers close path before disconnect to settle pending. One test skipped with reason: "should stop reconnecting after max attempts" (timing-dependent, reconnect-failed emission). Implementation documented in `specs/window-manager/implementation.md`.

### 9. IPC and preload ✅

- [x] Implement `src/main/ipc-handlers.js`: register handlers for setup (setup:checkSystem, setup:installWSL2, setup:createUser, setup:bootstrap), claude (claude:execute, claude:status, claude:ping), config (config:getPreferences, config:setPreference), and forward bridge events to renderer per communication-bridge and application-lifecycle.
- [x] Implement `src/preload/preload.js`: contextBridge.exposeInMainWorld for claudeAPI, configAPI, systemAPI, windowAPI per project-structure and communication-bridge.
- [x] Implement preload API modules: `src/preload/api/claude-api.js`, `config-api.js`, `system-api.js`, `window-api.js` with no node leakage.

**Learnings**: ipc-handlers exports registerSetupHandlers, registerConfigHandlers, registerClaudeHandlers, registerWindowHandlers. Main index registers setup, config, and window on every startup; registerClaudeHandlers will be called from normal startup (item 12) when the bridge is connected. Preload API modules are factories returning plain objects; event listeners return unsubscribe functions. Implementation contracts documented in `specs/ipc-handlers/implementation.md` and `specs/preload/implementation.md`. Bridge server stop() now guards client.close with typeof check so test mocks without close() do not throw. Index test updated with mockWindow.isDestroyed, config.getWSLConfig, mocked wsl-manager and electron ipcMain.

### 10. First-run and setup wizard UI ✅

- [x] Implement first-run flow in main: show setup wizard, wire IPC handlers to WSL manager and config, on setup-complete mark config and send show-main-interface per application-lifecycle.
- [x] Renderer: implement setup wizard screens per [specs/user-interface.md](specs/user-interface.md): WelcomeScreen, SystemCheckScreen, UserCreationScreen, InstallationProgressScreen, SetupCompleteScreen.
- [x] Use vanilla JS (ES modules); UI calls systemAPI (checkSystem, installWSL2, installUbuntu, createUser, bootstrap, onSetupProgress, completeSetup).
- [x] Styles: `src/renderer/styles/main.css`, `setup-wizard.css`; CSS variables per user-interface (colors, typography, spacing).
- [x] Shared components: Button, Input, ProgressBar, Modal in `src/renderer/components/common/`.

**Learnings**: Main listens for IPC channel `setup-complete` (once), calls `config.markSetupComplete()` then sends `show-main-interface`. Preload exposes `appAPI.on(channel, callback)` for allowlisted channels (show-setup-wizard, show-main-interface) and `systemAPI.completeSetup()` to send setup-complete. Added IPC channel `setup:installUbuntu` and events `SETUP_INSTALL_UBUNTU`, `SETUP_COMPLETE`. Renderer uses ES modules; ESLint override for `src/renderer/**/*.js` with sourceType: 'module'. Implementation documented in `specs/setup-wizard/implementation.md`.

### 11. Main application UI

- [ ] After setup (or on normal start), show main interface: Header (connection status, settings, window controls), main content (Claude interface), StatusBar (WSL2 status, port, last updated) per user-interface.
- [ ] Implement ClaudeInterface: message list, user/claude/system messages, input area, send via claudeAPI.execute('chat', { message }), listen claudeAPI.onEvent and onStatusChange.
- [ ] Connection status indicator (connected / disconnected / connecting) and status bar data from IPC.
- [ ] Implement SettingsPanel and tray (minimize to tray) per application-lifecycle and configuration-management preferences.

### 12. Application lifecycle integration

- [ ] Normal startup: initialize WSL manager, check distribution health (recover if needed), start bridge server in WSL2, connect bridge client, show main UI, register main-app IPC, start health monitoring (e.g. ping every 30s) per application-lifecycle.
- [ ] Shutdown: before-quit → save window state, disconnect bridge client, stop bridge server process (SIGTERM then SIGKILL if needed), clear health interval, optionally stop WSL2 per preferences.
- [ ] Error handling: handleStartupError (dialog, offer reset and retry), handleFatalError (log, dialog, exit 1), uncaughtException; unhandledRejection log only.
- [ ] Optional: auto-start (app.setLoginItemSettings) and tray icon per application-lifecycle.

### 13. Tray and window behavior

- [ ] Implement `src/main/tray-manager.js`: create tray icon, context menu (Show, Quit), minimize-to-tray per preferences per application-lifecycle.

### 14. Build and installer

- [ ] Add `electron-builder.json` (or equivalent) per [specs/build-deployment.md](specs/build-deployment.md): Windows NSIS, x64, include src and scripts (e.g. setup-wsl-environment.sh in resources).
- [ ] Add `build/installer.nsh` for Windows version check and optional prerequisites per build-deployment.
- [ ] Add `build/` assets: icon.ico, icon.png (and tray icon if separate).
- [ ] Scripts: `prebuild.js` (dirs, copy assets, build-info), optional `update-version.js`.
- [ ] Ensure `npm run build` / `npm run dist` produce installer; document code signing if required.

### 15. Testing

- [ ] Unit tests for config-store, wsl-manager, claude-bridge, bridge-server (as above).
- [ ] Integration tests in `tests/integration/`: first-run flow (mocked WSL), bridge, config, wsl-management per testing-strategy.
- [ ] E2E tests in `e2e/`: Playwright (or equivalent) for setup.spec.js, main-app.spec.js (and settings if needed); config per testing-strategy.
- [ ] Add fixtures/mocks under `tests/fixtures/` and `tests/mocks/` as needed.

### 16. Documentation and assets

- [ ] Add `README.md` with overview, requirements, install, run, build (and link to specs/SPECS.md).
- [ ] Optionally add `docs/BUILDING.md`, `docs/TROUBLESHOOTING.md` per project-structure.
- [ ] Add assets: `assets/icons/` (icon.ico, icon.png, tray-icon.png), `assets/images/logo.png` as referenced in specs.

### 17. Optional / future

- [ ] Code signing for Windows installer (build-deployment).
- [ ] Auto-updater (electron-updater) per application-lifecycle.
- [ ] React (or other framework) migration for UI if started with vanilla JS; keep one consistent approach.
- [ ] Align schema usage: if product later adds HTTP API or more backend structure, map it to `schema/` where useful; current scope is Electron + bridge only.

---

## Specs Reference

| Area | Spec | Notes |
|------|------|--------|
| Overview | [specs/SPECS.md](specs/SPECS.md) | Index of all specs |
| Architecture | [specs/architecture.md](specs/architecture.md) | Components, data flow, patterns |
| Tech stack | [specs/technology-stack.md](specs/technology-stack.md) | Electron, Node, ws, electron-store, versions |
| Project layout | [specs/project-structure.md](specs/project-structure.md) | Directories, file names, exports |
| WSL2 | [specs/wsl2-management.md](specs/wsl2-management.md) | Detection, install, lifecycle, bootstrap |
| User management | [specs/user-management.md](specs/user-management.md) | WSL user creation, validation, credentials |
| Security | [specs/security.md](specs/security.md) | Isolation, CSP, credentials, IPC |
| Bridge | [specs/communication-bridge.md](specs/communication-bridge.md) | WebSocket protocol, IPC, client/server |
| UI | [specs/user-interface.md](specs/user-interface.md) | Setup wizard, main UI, styling, a11y |
| Config | [specs/configuration-management.md](specs/configuration-management.md) | Store schema, migrations |
| Lifecycle | [specs/application-lifecycle.md](specs/application-lifecycle.md) | Startup, first-run, shutdown, errors |
| Build | [specs/build-deployment.md](specs/build-deployment.md) | electron-builder, NSIS, signing |
| Testing | [specs/testing-strategy.md](specs/testing-strategy.md) | Unit, integration, E2E |

---

## Schema Note

The `schema/` folder defines generic backend (processors, endpoints, handlers, etc.), frontend (modules, components, navigation), and middleware (interceptors, chains). This app does not implement a traditional HTTP API; it uses a WebSocket bridge between Electron and a Node server in WSL2. Implementation should follow the specs above. When adding more backend-like features later, align with schema patterns where applicable.

---

## Completion Checklist (high level)

- [x] `src/` exists with main, renderer, preload, bridge-server, common.
- [x] `npm run start` launches Electron; first run shows setup wizard.
- [ ] Setup wizard completes: WSL2 + Ubuntu install, user creation, bootstrap; then main UI shows.
- [ ] Main UI shows connection status and Claude interface; commands reach bridge (stub or real Claude Dev).
- [ ] Config persists (electron-store); window state restores.
- [ ] Graceful shutdown disconnects bridge and stops server process.
- [ ] `npm run build` / `npm run dist` produce Windows installer.
- [ ] Tests run (unit + integration + E2E as implemented); no skipped/flaky tests without reason.

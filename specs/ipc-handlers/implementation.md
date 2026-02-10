# IPC Handlers Implementation

## Overview

The IPC handlers module (`src/main/ipc-handlers.js`) registers all main-process IPC handlers for the renderer, and forwards bridge and WSL events to the renderer. It is the single place where `ipcMain.handle()` is called for setup, config, claude, and window channels.

## Implementation Date

February 10, 2026

## Why This Module

- **Single source of truth**: All IPC channel contracts are registered here; preload only invokes these channels.
- **Testability**: Handlers can be unit-tested with mocked config, WSL manager, and bridge.
- **Event forwarding**: Main process owns the bridge and WSL manager; it forwards their events to the renderer so the UI can react without direct access to those objects.

## Contracts and Interfaces

### Exported Functions

| Function | Parameters | Purpose |
|----------|------------|---------|
| `registerSetupHandlers(mainWindow, config, wslManager)` | BrowserWindow, ConfigStore, WSLManager | Registers setup:checkSystem, setup:installWSL2, setup:createUser, setup:bootstrap; forwards install-progress and bootstrap-progress as `setup-progress` |
| `registerConfigHandlers(mainWindow, config)` | BrowserWindow, ConfigStore | Registers config:getPreferences, config:setPreference; sends `preference-updated` when a preference is set |
| `registerClaudeHandlers(mainWindow, claudeBridge)` | BrowserWindow, ClaudeBridge | Registers claude:execute, claude:status, claude:ping; forwards `claude-event`, `claude-status` (connected/disconnected) |
| `registerWindowHandlers(mainWindow)` | BrowserWindow | Registers window:minimize, window:maximize, window:close |

### IPC Channels (from `src/common/events.js`)

- **Setup**: `setup:checkSystem`, `setup:installWSL2`, `setup:createUser`, `setup:bootstrap`
- **Config**: `config:getPreferences`, `config:setPreference`
- **Claude**: `claude:execute`, `claude:status`, `claude:ping`
- **Window**: `window:minimize`, `window:maximize`, `window:close`

### Renderer Channels (main → renderer, via `webContents.send`)

- `setup-progress` – `{ stage: 'wsl2' | 'bootstrap', message?, output?, ... }`
- `preference-updated` – `{ key, value }`
- `claude-event` – bridge event payload `{ event, data }`
- `claude-status` – `{ connected: boolean }`

### Handler Response Shapes

- **setup:checkSystem**: `{ wslInstalled, wsl2Enabled, rebootRequired }`
- **setup:installWSL2** / **setup:createUser** / **setup:bootstrap**: `{ success: true }`
- **config:getPreferences**: preferences object from config store
- **claude:execute**: `{ success: boolean, result? }` or `{ success: false, error: string }`
- **claude:status**: `{ connected: boolean }`
- **claude:ping**: `{ alive: boolean }`

## Usage in Main Process

Called from `src/main/index.js` after creating the main window:

- On every startup: `registerSetupHandlers`, `registerConfigHandlers`, `registerWindowHandlers` (setup and config are used by both first-run wizard and main UI).
- When bridge is available (normal flow, item 12): `registerClaudeHandlers(mainWindow, claudeBridge)`.

## Tests

- **Location**: `src/main/__tests__/ipc-handlers.test.js`
- **Scope**: Each register function is tested with mocked mainWindow, config, wslManager, and claudeBridge. Tests assert that the correct IPC handlers are registered and that invoking them calls the expected dependencies and returns the documented shapes. Event forwarding is asserted by triggering WSL/bridge events and checking `webContents.send` calls.

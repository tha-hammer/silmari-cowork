# Preload Implementation

## Overview

The preload script and API modules (`src/preload/`) expose a safe, minimal API to the renderer via `contextBridge`. No Node or Electron APIs leak into the renderer; only the documented methods and events are available on `window.claudeAPI`, `window.configAPI`, `window.systemAPI`, and `window.windowAPI`.

## Implementation Date

February 10, 2026

## Why Preload APIs

- **Security**: Renderer runs with `contextIsolation: true` and `nodeIntegration: false`. All main-process access goes through IPC; the preload is the only bridge.
- **Single API surface**: UI code uses the same names (e.g. `systemAPI.checkSystem()`) regardless of how IPC is implemented.
- **No Node leakage**: Only the returned objects from the API factories are exposed; `require`, `process`, and `ipcRenderer` are not exposed to the renderer.

## File Layout

```
src/preload/
├── preload.js           # contextBridge.exposeInMainWorld for all four APIs
└── api/
    ├── claude-api.js    # createClaudeAPI()
    ├── config-api.js    # createConfigAPI()
    ├── system-api.js    # createSystemAPI()
    └── window-api.js    # createWindowAPI()
```

Each API module uses `require('electron').ipcRenderer` and `require('../../common/events').IPC_CHANNELS` (preload runs in a context where `require` is available). They return plain objects with no references to Node/Electron.

## Exposed APIs

### window.claudeAPI

| Method | Returns | Notes |
|--------|--------|------|
| `execute(command, args)` | `Promise<{ success, result? \| error? }>` | Invokes `claude:execute` |
| `getStatus()` | `Promise<{ connected }>` | Invokes `claude:status` |
| `ping()` | `Promise<{ alive }>` | Invokes `claude:ping` |
| `onEvent(callback)` | `() => void` (unsubscribe) | Listens `claude-event` |
| `onStatusChange(callback)` | `() => void` (unsubscribe) | Listens `claude-status` |

### window.configAPI

| Method | Returns | Notes |
|--------|--------|------|
| `getPreferences()` | `Promise<object>` | Invokes `config:getPreferences` |
| `setPreference(key, value)` | `Promise<void>` | Invokes `config:setPreference` |
| `onPreferenceUpdated(callback)` | `() => void` (unsubscribe) | Listens `preference-updated` |

### window.systemAPI

| Method | Returns | Notes |
|--------|--------|------|
| `checkSystem()` | `Promise<{ wslInstalled, wsl2Enabled, rebootRequired }>` | Invokes `setup:checkSystem` |
| `installWSL2()` | `Promise<{ success }>` | Invokes `setup:installWSL2` |
| `createUser(username, password)` | `Promise<{ success }>` | Invokes `setup:createUser` |
| `bootstrap()` | `Promise<{ success }>` | Invokes `setup:bootstrap` |
| `onSetupProgress(callback)` | `() => void` (unsubscribe) | Listens `setup-progress` |

### window.windowAPI

| Method | Returns | Notes |
|--------|--------|------|
| `minimize()` | `Promise<void>` | Invokes `window:minimize` |
| `maximize()` | `Promise<void>` | Invokes `window:maximize` (toggles if already maximized) |
| `close()` | `Promise<void>` | Invokes `window:close` |

## Event Listener Cleanup

All `on*` methods return an unsubscribe function so the renderer can remove listeners and avoid leaks when components unmount.

## Tests

Preload scripts run inside Electron’s preload context and are not unit-tested in Node. Contract tests for the IPC layer live in `src/main/__tests__/ipc-handlers.test.js`. E2E or integration tests (e.g. Playwright) can assert that `window.claudeAPI`, `window.configAPI`, `window.systemAPI`, and `window.windowAPI` exist and that their methods behave as documented.

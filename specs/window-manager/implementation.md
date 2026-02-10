# Window Manager Implementation

## Overview

The window manager creates and manages the main Electron window using persisted state from ConfigStore. It ensures the main window is created with correct security settings (contextIsolation, no nodeIntegration, sandbox), restores bounds and maximized state, and saves state on close.

## Implementation Details

### Location

- **Source**: `src/main/window-manager.js`
- **Tests**: `src/main/__tests__/window-manager.test.js`
- **Coverage**: 9 tests covering createMainWindow and saveWindowState

### Dependencies

- `electron`: BrowserWindow
- `path`: Resolving preload and renderer paths
- ConfigStore (injected): `getWindowState()`, `saveWindowState(state)`

### Contracts (from application-lifecycle and security)

- **createMainWindow(config)**  
  - Uses `config.getWindowState()` for width, height, x, y, isMaximized.  
  - Creates BrowserWindow with `webPreferences`: contextIsolation: true, nodeIntegration: false, sandbox: true, preload script.  
  - Loads `renderer/index.html`.  
  - Shows window on `ready-to-show`; if state is maximized, calls `window.maximize()` before show.  
  - On `close`, persists state via `saveWindowState(window, config)`.  
  - Returns the BrowserWindow instance.

- **saveWindowState(window, config)**  
  - No-op if `window.isDestroyed()`.  
  - Reads `window.getBounds()` and `window.isMaximized()`, then calls `config.saveWindowState({ width, height, x, y, isMaximized })`.

### Defaults

- Width: 1200, height: 800 when windowState has no dimensions.

## Why Tests Matter

- **Window state persistence**: Tests ensure bounds and maximized flag are read from config and saved on close so the app restores correctly across restarts.
- **Security**: Tests assert contextIsolation, nodeIntegration: false, and sandbox so renderer cannot access Node or main process.
- **No save when destroyed**: Prevents writing invalid state or touching config after window teardown.

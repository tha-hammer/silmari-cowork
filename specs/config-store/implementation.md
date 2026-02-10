# ConfigStore Implementation

## Overview

The `ConfigStore` class provides a secure, schema-validated configuration storage system using electron-store. It manages application settings, user preferences, WSL2 configuration, and session state.

## Implementation Details

### Location

- **Source**: `src/main/config-store.js`
- **Tests**: `src/main/__tests__/config-store.test.js`
- **Coverage**: 100% (41 passing tests)

### Dependencies

- `electron-store` (^8.1.0): Configuration storage with encryption and schema validation
- `node-machine-id`: Machine-specific encryption key derivation
- `crypto` (Node.js built-in): SHA-256 hashing for encryption keys

### Security

The ConfigStore implements encryption at rest using:
- **Algorithm**: AES-256-CBC (via electron-store)
- **Key Derivation**: SHA-256 hash of machine ID
- **Key Length**: 256 bits (64 hex characters)
- **Storage**: Encrypted JSON file in user data directory

**Security Note**: Passwords are never stored. Only usernames and boolean flags for credential status are persisted.

## API Reference

### Constructor

```javascript
new ConfigStore(options?)
```

**Parameters**:
- `options.cwd` (string, optional): Custom directory for config storage (primarily for testing)

**Example**:
```javascript
const config = new ConfigStore();
```

### Core Methods

#### `get(key, defaultValue?)`

Retrieves a configuration value.

**Parameters**:
- `key` (string): Configuration key (supports dot notation)
- `defaultValue` (any, optional): Value to return if key doesn't exist

**Returns**: Configuration value or default

**Example**:
```javascript
const port = config.get('bridgePort'); // 8765
const theme = config.get('preferences.theme'); // 'dark'
```

#### `set(key, value)`

Sets a configuration value with schema validation.

**Parameters**:
- `key` (string): Configuration key (supports dot notation)
- `value` (any): Value to set (must match schema)

**Throws**: Error if value doesn't match schema constraints

**Example**:
```javascript
config.set('bridgePort', 9000);
config.set('preferences.theme', 'light');
```

#### `has(key)`

Checks if a configuration key exists.

**Parameters**:
- `key` (string): Configuration key

**Returns**: boolean

**Example**:
```javascript
if (config.has('wslUsername')) {
  console.log('Username configured');
}
```

#### `delete(key)`

Removes a configuration key.

**Parameters**:
- `key` (string): Configuration key to delete

**Example**:
```javascript
config.delete('wslUsername');
```

#### `clear()`

Removes all configuration data (defaults will be reapplied from schema).

**Example**:
```javascript
config.clear(); // Reset to defaults
```

### Setup Methods

#### `isFirstRun()`

Checks if this is the first application run.

**Returns**: boolean

**Example**:
```javascript
if (config.isFirstRun()) {
  showSetupWizard();
}
```

#### `markSetupComplete()`

Marks the initial setup as complete.

**Side Effects**:
- Sets `isFirstRun` to `false`
- Sets `setupCompleted` to `true`
- Sets `setupCompletedAt` to current ISO timestamp

**Example**:
```javascript
config.markSetupComplete();
```

### WSL Configuration Methods

#### `getWSLConfig()`

Retrieves WSL2 configuration.

**Returns**: Object with properties:
- `distro` (string): Distribution name (e.g., "Ubuntu")
- `username` (string|undefined): WSL2 username
- `credentialsSet` (boolean): Whether credentials have been configured

**Example**:
```javascript
const { distro, username, credentialsSet } = config.getWSLConfig();
```

#### `setWSLConfig(config)`

Updates WSL2 configuration.

**Parameters**:
- `config.distro` (string, optional): Distribution name
- `config.username` (string, optional): WSL2 username
- `config.credentialsSet` (boolean, optional): Credentials status

**Example**:
```javascript
config.setWSLConfig({
  username: 'myuser',
  credentialsSet: true
});
```

### Bridge Configuration Methods

#### `getBridgeConfig()`

Retrieves communication bridge configuration.

**Returns**: Object with properties:
- `host` (string): Bridge host (default: "127.0.0.1")
- `port` (number): Bridge port (default: 8765)

**Example**:
```javascript
const { host, port } = config.getBridgeConfig();
const bridge = new ClaudeBridge({ host, port });
```

### Preference Methods

#### `getPreferences()`

Retrieves all user preferences.

**Returns**: Object with properties:
- `theme` (string): UI theme ('light' | 'dark' | 'system')
- `fontSize` (number): Font size (10-24)
- `autoStart` (boolean): Start on boot
- `minimizeToTray` (boolean): Minimize to tray behavior
- `notifications` (boolean): System notifications enabled

**Example**:
```javascript
const prefs = config.getPreferences();
applyTheme(prefs.theme);
```

#### `setPreference(key, value)`

Updates a single preference.

**Parameters**:
- `key` (string): Preference name
- `value` (any): Preference value (must match schema)

**Example**:
```javascript
config.setPreference('theme', 'dark');
config.setPreference('fontSize', 16);
```

### Window State Methods

#### `getWindowState()`

Retrieves saved window state.

**Returns**: Object with properties:
- `width` (number): Window width (default: 1200)
- `height` (number): Window height (default: 800)
- `x` (number|undefined): Window X position
- `y` (number|undefined): Window Y position
- `isMaximized` (boolean): Maximized state

**Example**:
```javascript
const state = config.getWindowState();
const window = new BrowserWindow({
  width: state.width,
  height: state.height,
  x: state.x,
  y: state.y
});
if (state.isMaximized) window.maximize();
```

#### `saveWindowState(state)`

Saves window state.

**Parameters**:
- `state.width` (number): Window width
- `state.height` (number): Window height
- `state.x` (number): Window X position
- `state.y` (number): Window Y position
- `state.isMaximized` (boolean): Maximized state

**Example**:
```javascript
window.on('close', () => {
  const bounds = window.getBounds();
  config.saveWindowState({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    isMaximized: window.isMaximized()
  });
});
```

### Session Methods

#### `recordLaunch()`

Records an application launch.

**Side Effects**:
- Sets `lastLaunch` to current ISO timestamp
- Increments `totalLaunches` counter

**Example**:
```javascript
app.on('ready', () => {
  config.recordLaunch();
  // ...
});
```

### Internal Methods

#### `getOrCreateEncryptionKey()`

Generates or retrieves the encryption key for the config store.

**Returns**: string (64-character hex string)

**Note**: This method is public for testing but should not be called directly in application code.

#### `getMigrations()`

Defines configuration schema migrations for version updates.

**Returns**: Object mapping version strings to migration functions

**Current Versions**:
- `0.1.0`: Initial version (no migration)
- `0.2.0`: Example migration for preference restructuring

## Configuration Schema

### First-Run and Setup

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `isFirstRun` | boolean | `true` | First time running |
| `setupCompleted` | boolean | `false` | Setup completion status |
| `setupCompletedAt` | string | - | ISO timestamp of completion |

### WSL2 Configuration

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `wslDistro` | string | `"Ubuntu"` | Distribution name |
| `wslUsername` | string | - | WSL2 username |
| `credentialsSet` | boolean | `false` | Credentials configured |

### Communication Settings

| Key | Type | Default | Constraints | Description |
|-----|------|---------|-------------|-------------|
| `bridgePort` | number | `8765` | 1024-65535 | WebSocket port |
| `bridgeHost` | string | `"127.0.0.1"` | - | WebSocket host |

### Preferences

| Key | Type | Default | Constraints | Description |
|-----|------|---------|-------------|-------------|
| `preferences.theme` | string | `"dark"` | light\|dark\|system | UI theme |
| `preferences.fontSize` | number | `14` | 10-24 | Font size |
| `preferences.autoStart` | boolean | `false` | - | Start on boot |
| `preferences.minimizeToTray` | boolean | `false` | - | Minimize behavior |
| `preferences.notifications` | boolean | `true` | - | System notifications |

### Claude Dev Settings

| Key | Type | Default | Constraints | Description |
|-----|------|---------|-------------|-------------|
| `claudeSettings.workspacePath` | string | `"~/claude-workspace"` | - | Workspace path |
| `claudeSettings.autoSave` | boolean | `true` | - | Auto-save conversations |
| `claudeSettings.maxHistorySize` | number | `1000` | 100-10000 | Max messages |

### Window State

| Key | Type | Default | Constraints | Description |
|-----|------|---------|-------------|-------------|
| `windowState.width` | number | `1200` | min: 800 | Window width |
| `windowState.height` | number | `800` | min: 600 | Window height |
| `windowState.x` | number | - | - | X position |
| `windowState.y` | number | - | - | Y position |
| `windowState.isMaximized` | boolean | `false` | - | Maximized state |

### Session Data

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `lastLaunch` | string | - | ISO timestamp of last launch |
| `totalLaunches` | number | `0` | Total launch count |

## Test Coverage

### Test Categories

- **Initialization** (4 tests): Default values, schema initialization
- **Persistence** (2 tests): Cross-instance data persistence
- **Schema Validation** (7 tests): Port ranges, enum values, numeric constraints
- **Setup Flow** (3 tests): First-run detection, setup completion
- **WSL Configuration** (5 tests): Config getters/setters
- **Bridge Configuration** (2 tests): Bridge settings
- **Preferences** (3 tests): Preference management
- **Window State** (3 tests): Window state persistence
- **Launch Recording** (4 tests): Launch tracking
- **Basic Operations** (3 tests): CRUD operations
- **Encryption** (2 tests): Key generation and consistency
- **Claude Settings** (2 tests): Claude-specific configuration

### Test Isolation

Each test runs in an isolated temporary directory to prevent state leakage. The `cwd` option is used to explicitly set the config directory per test.

## Integration Points

### Main Process

The ConfigStore is instantiated once in the main process and used throughout the application lifecycle:

```javascript
// src/main/index.js
const ConfigStore = require('./config-store');
const config = new ConfigStore();

// Use for first-run detection
if (config.isFirstRun()) {
  showSetupWizard();
} else {
  startNormalFlow();
}

// Record launch
config.recordLaunch();

// Restore window state
const windowState = config.getWindowState();
```

### IPC Handlers

Configuration is exposed to the renderer process via IPC handlers (to be implemented in item 9):

```javascript
ipcMain.handle('config:get', (event, key) => config.get(key));
ipcMain.handle('config:set', (event, key, value) => config.set(key, value));
ipcMain.handle('config:getPreferences', () => config.getPreferences());
ipcMain.handle('config:setPreference', (event, key, value) => {
  config.setPreference(key, value);
  mainWindow.webContents.send('config:preferenceChanged', { key, value });
});
```

### WSL Manager Integration

WSL manager uses config for distribution settings (to be implemented in item 4):

```javascript
const wslConfig = config.getWSLConfig();
const wslManager = new WSLManager(wslConfig);
```

### Bridge Client Integration

Bridge client uses config for connection settings (to be implemented in item 7):

```javascript
const bridgeConfig = config.getBridgeConfig();
const bridge = new ClaudeBridge(bridgeConfig);
```

## Why This Implementation

### Encryption Choice

Using machine-ID-based key derivation provides:
- Deterministic keys per machine (no key storage needed)
- Automatic encryption without user interaction
- Protection against casual file inspection

**Trade-off**: If the machine is compromised, the config can be decrypted. For stronger security, future iterations could use OS keychain (keytar) as described in specs/security.md.

### Schema Validation

electron-store's built-in schema validation ensures:
- Type safety at runtime
- Constraint enforcement (ranges, enums)
- Default value management
- Invalid config auto-clearing

This prevents configuration corruption and provides fail-safe behavior.

### Convenience Methods

High-level methods like `getWSLConfig()` and `saveWindowState()` provide:
- Clear, semantic API
- Grouped related settings
- Type safety through encapsulation
- Easier testing and mocking

### Migration Support

The migration system allows:
- Schema evolution over time
- Backward compatibility
- Automatic config upgrades
- Safe version transitions

## Future Enhancements

1. **Keytar Integration**: Use OS credential manager for encryption keys (specs/security.md recommends this)
2. **Config Backup**: Automatic backups before risky operations
3. **Config Reset**: Full or selective reset to defaults
4. **Validation Hooks**: Custom validators for complex constraints
5. **Change Events**: Notify observers of configuration changes
6. **Config Export/Import**: User-facing backup/restore functionality

## Related Specifications

- [specs/configuration-management.md](../configuration-management.md): Full configuration spec
- [specs/security.md](../security.md): Security requirements and best practices
- [specs/testing-strategy.md](../testing-strategy.md): Testing approach and coverage targets

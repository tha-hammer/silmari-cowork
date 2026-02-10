# Configuration Management Specification

## Overview

Configuration management handles persistent storage of application settings, user preferences, and system state using electron-store for secure, schema-validated configuration.

## Configuration Store Architecture

### Storage Location

**Windows Path**: `%APPDATA%\silmari-coworker\config.json`

**Example**: `C:\Users\Username\AppData\Roaming\silmari-coworker\config.json`

### Store Implementation

```javascript
// main/config-store.js
const Store = require('electron-store');
const crypto = require('crypto');

const schema = {
  // First-run and setup
  isFirstRun: {
    type: 'boolean',
    default: true,
    description: 'Whether this is the first time the app is running'
  },
  setupCompleted: {
    type: 'boolean',
    default: false,
    description: 'Whether initial setup has been completed'
  },
  setupCompletedAt: {
    type: 'string',
    format: 'date-time',
    description: 'Timestamp when setup was completed'
  },
  
  // WSL2 Configuration
  wslDistro: {
    type: 'string',
    default: 'Ubuntu',
    description: 'Name of the WSL2 distribution'
  },
  wslUsername: {
    type: 'string',
    description: 'Username for the WSL2 user'
  },
  credentialsSet: {
    type: 'boolean',
    default: false,
    description: 'Whether WSL2 user credentials have been set'
  },
  
  // Communication Settings
  bridgePort: {
    type: 'number',
    default: 8765,
    minimum: 1024,
    maximum: 65535,
    description: 'Port for the communication bridge'
  },
  bridgeHost: {
    type: 'string',
    default: '127.0.0.1',
    description: 'Host for the communication bridge'
  },
  
  // Application Preferences
  preferences: {
    type: 'object',
    properties: {
      theme: {
        type: 'string',
        enum: ['light', 'dark', 'system'],
        default: 'dark'
      },
      fontSize: {
        type: 'number',
        minimum: 10,
        maximum: 24,
        default: 14
      },
      autoStart: {
        type: 'boolean',
        default: false,
        description: 'Start application on system boot'
      },
      minimizeToTray: {
        type: 'boolean',
        default: false,
        description: 'Minimize to system tray instead of closing'
      },
      notifications: {
        type: 'boolean',
        default: true,
        description: 'Show system notifications'
      }
    }
  },
  
  // Claude Dev Settings
  claudeSettings: {
    type: 'object',
    properties: {
      workspacePath: {
        type: 'string',
        default: '~/claude-workspace',
        description: 'Path to Claude workspace in WSL2'
      },
      autoSave: {
        type: 'boolean',
        default: true,
        description: 'Automatically save conversation history'
      },
      maxHistorySize: {
        type: 'number',
        default: 1000,
        minimum: 100,
        maximum: 10000,
        description: 'Maximum number of messages to keep in history'
      }
    }
  },
  
  // Window State
  windowState: {
    type: 'object',
    properties: {
      width: {
        type: 'number',
        default: 1200,
        minimum: 800
      },
      height: {
        type: 'number',
        default: 800,
        minimum: 600
      },
      x: {
        type: 'number'
      },
      y: {
        type: 'number'
      },
      isMaximized: {
        type: 'boolean',
        default: false
      }
    }
  },
  
  // Session Data
  lastLaunch: {
    type: 'string',
    format: 'date-time',
    description: 'Timestamp of last application launch'
  },
  totalLaunches: {
    type: 'number',
    default: 0,
    minimum: 0,
    description: 'Total number of times the application has been launched'
  }
};

class ConfigStore {
  constructor() {
    // Get or create encryption key
    const encryptionKey = this.getOrCreateEncryptionKey();
    
    this.store = new Store({
      schema,
      encryptionKey,
      clearInvalidConfig: true,
      migrations: this.getMigrations()
    });
  }
  
  getOrCreateEncryptionKey() {
    // Use electron-store's default encryption or implement custom key management
    // For now, generate a deterministic key based on machine ID
    const machineId = require('node-machine-id').machineIdSync();
    return crypto.createHash('sha256').update(machineId).digest('hex');
  }
  
  getMigrations() {
    return {
      '0.1.0': (store) => {
        // Initial version, no migrations needed
      },
      '0.2.0': (store) => {
        // Example: Migrate old preference structure
        if (store.has('theme')) {
          const theme = store.get('theme');
          store.delete('theme');
          store.set('preferences.theme', theme);
        }
      }
    };
  }
  
  // Convenience methods
  get(key, defaultValue) {
    return this.store.get(key, defaultValue);
  }
  
  set(key, value) {
    this.store.set(key, value);
  }
  
  has(key) {
    return this.store.has(key);
  }
  
  delete(key) {
    this.store.delete(key);
  }
  
  clear() {
    this.store.clear();
  }
  
  // Specialized getters/setters
  isFirstRun() {
    return this.get('isFirstRun', true);
  }
  
  markSetupComplete() {
    this.set('isFirstRun', false);
    this.set('setupCompleted', true);
    this.set('setupCompletedAt', new Date().toISOString());
  }
  
  getWSLConfig() {
    return {
      distro: this.get('wslDistro'),
      username: this.get('wslUsername'),
      credentialsSet: this.get('credentialsSet', false)
    };
  }
  
  setWSLConfig(config) {
    if (config.distro) this.set('wslDistro', config.distro);
    if (config.username) this.set('wslUsername', config.username);
    if (config.credentialsSet !== undefined) {
      this.set('credentialsSet', config.credentialsSet);
    }
  }
  
  getBridgeConfig() {
    return {
      host: this.get('bridgeHost'),
      port: this.get('bridgePort')
    };
  }
  
  getPreferences() {
    return this.get('preferences', {});
  }
  
  setPreference(key, value) {
    this.set(`preferences.${key}`, value);
  }
  
  getWindowState() {
    return this.get('windowState', {});
  }
  
  saveWindowState(state) {
    this.set('windowState', state);
  }
  
  recordLaunch() {
    this.set('lastLaunch', new Date().toISOString());
    const totalLaunches = this.get('totalLaunches', 0);
    this.set('totalLaunches', totalLaunches + 1);
  }
}

module.exports = ConfigStore;
```

## Configuration Categories

### 1. First-Run Configuration

**Purpose**: Track setup progress and first-run state

**Keys**:
- `isFirstRun`: Boolean indicating first launch
- `setupCompleted`: Boolean indicating completed setup
- `setupCompletedAt`: ISO timestamp of setup completion

**Usage**:
```javascript
// Check if first run
if (config.isFirstRun()) {
  // Show setup wizard
  showSetupWizard();
} else {
  // Normal startup
  startApplication();
}

// After successful setup
config.markSetupComplete();
```

### 2. WSL2 Configuration

**Purpose**: Store WSL2-related settings

**Keys**:
- `wslDistro`: Distribution name (e.g., "Ubuntu")
- `wslUsername`: WSL2 user account name
- `credentialsSet`: Boolean flag for credential status

**Usage**:
```javascript
const wslConfig = config.getWSLConfig();
console.log(`Using WSL2 distribution: ${wslConfig.distro}`);
console.log(`Username: ${wslConfig.username}`);

// Update after user creation
config.setWSLConfig({
  username: 'newuser',
  credentialsSet: true
});
```

### 3. Communication Configuration

**Purpose**: WebSocket bridge settings

**Keys**:
- `bridgeHost`: Localhost address (127.0.0.1)
- `bridgePort`: Port number (default 8765)

**Usage**:
```javascript
const bridgeConfig = config.getBridgeConfig();
const bridge = new ClaudeBridge({
  host: bridgeConfig.host,
  port: bridgeConfig.port
});
```

### 4. User Preferences

**Purpose**: Customizable application settings

**Keys**:
- `preferences.theme`: UI theme (light/dark/system)
- `preferences.fontSize`: Text size (10-24)
- `preferences.autoStart`: Start on boot
- `preferences.minimizeToTray`: Tray behavior
- `preferences.notifications`: Enable notifications

**Usage**:
```javascript
const prefs = config.getPreferences();

// Apply theme
applyTheme(prefs.theme);

// Update preference
config.setPreference('theme', 'dark');
```

### 5. Claude Dev Settings

**Purpose**: Claude-specific configuration

**Keys**:
- `claudeSettings.workspacePath`: Workspace directory
- `claudeSettings.autoSave`: Auto-save conversations
- `claudeSettings.maxHistorySize`: Message history limit

**Usage**:
```javascript
const claudeSettings = config.get('claudeSettings');
const workspacePath = claudeSettings.workspacePath;
```

### 6. Window State

**Purpose**: Preserve window size and position

**Keys**:
- `windowState.width`: Window width
- `windowState.height`: Window height
- `windowState.x`: X position
- `windowState.y`: Y position
- `windowState.isMaximized`: Maximized state

**Usage**:
```javascript
// Restore window state
const windowState = config.getWindowState();
const mainWindow = new BrowserWindow({
  width: windowState.width || 1200,
  height: windowState.height || 800,
  x: windowState.x,
  y: windowState.y
});

if (windowState.isMaximized) {
  mainWindow.maximize();
}

// Save on close
mainWindow.on('close', () => {
  const bounds = mainWindow.getBounds();
  config.saveWindowState({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    isMaximized: mainWindow.isMaximized()
  });
});
```

## IPC Integration

### Exposing Config to Renderer

```javascript
// preload/preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('configAPI', {
  get: (key) => ipcRenderer.invoke('config:get', key),
  set: (key, value) => ipcRenderer.invoke('config:set', key, value),
  getPreferences: () => ipcRenderer.invoke('config:getPreferences'),
  setPreference: (key, value) => ipcRenderer.invoke('config:setPreference', key, value),
  onPreferenceChange: (callback) => {
    ipcRenderer.on('config:preferenceChanged', (event, data) => callback(data));
  }
});
```

### Main Process Handlers

```javascript
// main/index.js
const { ipcMain } = require('electron');
const ConfigStore = require('./config-store');

const config = new ConfigStore();

function setupConfigIPC() {
  ipcMain.handle('config:get', (event, key) => {
    return config.get(key);
  });
  
  ipcMain.handle('config:set', (event, key, value) => {
    config.set(key, value);
    return true;
  });
  
  ipcMain.handle('config:getPreferences', () => {
    return config.getPreferences();
  });
  
  ipcMain.handle('config:setPreference', (event, key, value) => {
    config.setPreference(key, value);
    
    // Notify renderer of change
    mainWindow.webContents.send('config:preferenceChanged', {
      key,
      value
    });
    
    return true;
  });
}
```

### Renderer Usage

```javascript
// renderer/settings.js
async function loadSettings() {
  const preferences = await window.configAPI.getPreferences();
  
  document.getElementById('theme-select').value = preferences.theme;
  document.getElementById('font-size').value = preferences.fontSize;
  document.getElementById('auto-start').checked = preferences.autoStart;
}

async function saveSettings() {
  const theme = document.getElementById('theme-select').value;
  await window.configAPI.setPreference('theme', theme);
  
  // Will receive preferenceChanged event
}

// Listen for changes
window.configAPI.onPreferenceChange((data) => {
  console.log(`Preference changed: ${data.key} = ${data.value}`);
  
  // Apply change immediately
  if (data.key === 'theme') {
    applyTheme(data.value);
  }
});
```

## Configuration Validation

### Schema Validation

electron-store automatically validates against the schema:

```javascript
// This will throw an error
config.set('bridgePort', 99999); // Exceeds maximum of 65535

// This will throw an error
config.set('preferences.theme', 'invalid'); // Not in enum

// This is valid
config.set('preferences.theme', 'dark');
```

### Custom Validation

```javascript
class ConfigStore {
  set(key, value) {
    // Custom validation before setting
    if (key === 'wslUsername') {
      if (!this.validateUsername(value)) {
        throw new Error('Invalid username format');
      }
    }
    
    this.store.set(key, value);
  }
  
  validateUsername(username) {
    return /^[a-z][a-z0-9_-]*$/.test(username);
  }
}
```

## Configuration Migrations

### Version Migrations

```javascript
getMigrations() {
  return {
    '0.1.0': (store) => {
      // Initial version
    },
    
    '0.2.0': (store) => {
      // Restructure preferences
      if (store.has('theme')) {
        const theme = store.get('theme');
        store.delete('theme');
        store.set('preferences.theme', theme);
      }
    },
    
    '0.3.0': (store) => {
      // Add new settings with defaults
      if (!store.has('claudeSettings.maxHistorySize')) {
        store.set('claudeSettings.maxHistorySize', 1000);
      }
    }
  };
}
```

## Configuration Backup

### Automatic Backup

```javascript
class ConfigStore {
  backup() {
    const backupPath = path.join(
      app.getPath('userData'),
      `config-backup-${Date.now()}.json`
    );
    
    const data = this.store.store; // Get entire config
    fs.writeFileSync(backupPath, JSON.stringify(data, null, 2));
    
    console.log(`Config backed up to: ${backupPath}`);
    return backupPath;
  }
  
  restore(backupPath) {
    const data = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    
    // Validate against schema
    for (const [key, value] of Object.entries(data)) {
      this.set(key, value);
    }
    
    console.log('Config restored from backup');
  }
}
```

### Pre-Update Backup

```javascript
// Before updating config
config.backup();

// Perform risky operation
try {
  config.set('complexSetting', newValue);
} catch (error) {
  console.error('Config update failed:', error);
  // Optionally restore from backup
}
```

## Configuration Reset

### Full Reset

```javascript
class ConfigStore {
  reset() {
    this.store.clear();
    console.log('Configuration reset to defaults');
  }
  
  resetToDefaults() {
    const defaults = {
      bridgePort: 8765,
      bridgeHost: '127.0.0.1',
      preferences: {
        theme: 'dark',
        fontSize: 14,
        autoStart: false,
        minimizeToTray: false,
        notifications: true
      }
    };
    
    for (const [key, value] of Object.entries(defaults)) {
      this.set(key, value);
    }
  }
}
```

### Selective Reset

```javascript
// Reset only preferences
config.delete('preferences');
// Defaults will be applied from schema

// Reset only window state
config.delete('windowState');
```

## Security Considerations

### Encryption

- Configuration file is encrypted using machine-specific key
- Encryption key derived from machine ID
- No plain-text storage of sensitive data

### Sensitive Data

**Never Store**:
- Passwords
- API keys (if any in future)
- Session tokens (use memory only)

**Safe to Store**:
- Usernames
- Preferences
- Non-sensitive settings
- Flags and booleans

### File Permissions

```javascript
// Set restrictive permissions on config file (Unix-like systems)
const configPath = this.store.path;
fs.chmodSync(configPath, 0o600); // rw------- (owner only)
```

## Performance Considerations

### Lazy Loading

```javascript
class ConfigStore {
  constructor() {
    this._store = null;
  }
  
  get store() {
    if (!this._store) {
      this._store = new Store({ schema, encryptionKey });
    }
    return this._store;
  }
}
```

### Caching

```javascript
class ConfigStore {
  constructor() {
    this.store = new Store({ schema, encryptionKey });
    this.cache = new Map();
  }
  
  get(key, defaultValue) {
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }
    
    const value = this.store.get(key, defaultValue);
    this.cache.set(key, value);
    return value;
  }
  
  set(key, value) {
    this.store.set(key, value);
    this.cache.set(key, value);
  }
  
  clearCache() {
    this.cache.clear();
  }
}
```

## Testing Configuration

### Mock Config Store

```javascript
class MockConfigStore {
  constructor(initialData = {}) {
    this.data = { ...initialData };
  }
  
  get(key, defaultValue) {
    return this.data[key] !== undefined ? this.data[key] : defaultValue;
  }
  
  set(key, value) {
    this.data[key] = value;
  }
  
  has(key) {
    return key in this.data;
  }
  
  clear() {
    this.data = {};
  }
}
```

### Test Cases

```javascript
// Test configuration persistence
test('should persist window state', () => {
  const config = new ConfigStore();
  
  const state = {
    width: 1200,
    height: 800,
    x: 100,
    y: 100,
    isMaximized: false
  };
  
  config.saveWindowState(state);
  const retrieved = config.getWindowState();
  
  expect(retrieved).toEqual(state);
});
```

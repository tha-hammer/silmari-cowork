'use strict';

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
    },
    default: {
      theme: 'dark',
      fontSize: 14,
      autoStart: false,
      minimizeToTray: false,
      notifications: true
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
    },
    default: {
      workspacePath: '~/claude-workspace',
      autoSave: true,
      maxHistorySize: 1000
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
    },
    default: {
      width: 1200,
      height: 800,
      isMaximized: false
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
  constructor(options = {}) {
    // Get or create encryption key
    const encryptionKey = this.getOrCreateEncryptionKey();
    
    const storeOptions = {
      schema,
      encryptionKey,
      clearInvalidConfig: true,
      migrations: this.getMigrations()
    };
    
    // Allow overriding cwd for testing
    if (options.cwd) {
      storeOptions.cwd = options.cwd;
    }
    
    this.store = new Store(storeOptions);
  }
  
  getOrCreateEncryptionKey() {
    // Generate a deterministic key based on machine ID
    const machineId = require('node-machine-id').machineIdSync();
    return crypto.createHash('sha256').update(machineId).digest('hex');
  }
  
  getMigrations() {
    return {
      '0.1.0': () => {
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

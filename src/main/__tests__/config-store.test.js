'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');

// Mock node-machine-id for deterministic tests
jest.mock('node-machine-id', () => ({
  machineIdSync: () => 'test-machine-id-for-deterministic-tests'
}));

const ConfigStore = require('../config-store');

describe('ConfigStore', () => {
  let config;
  let tempDir;
  let originalAppData;

  beforeEach(() => {
    // Save original APPDATA
    originalAppData = process.env.APPDATA;
    
    // Create unique temp directory for isolated config storage
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `config-test-${Date.now()}-`));
    
    // Clear require cache to ensure fresh ConfigStore instance
    jest.clearAllMocks();
    
    // Pass explicit cwd to ensure proper isolation
    config = new ConfigStore({ cwd: tempDir });
  });

  afterEach(() => {
    // Restore original APPDATA
    if (originalAppData) {
      process.env.APPDATA = originalAppData;
    } else {
      delete process.env.APPDATA;
    }
    
    // Clean up temp directory
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (err) {
        // Ignore cleanup errors in tests
      }
    }
  });

  describe('initialization', () => {
    it('should create a config store instance', () => {
      expect(config).toBeDefined();
      expect(config.store).toBeDefined();
    });

    it('should initialize with default values', () => {
      expect(config.get('isFirstRun')).toBe(true);
      expect(config.get('setupCompleted')).toBe(false);
      expect(config.get('bridgePort')).toBe(8765);
      expect(config.get('bridgeHost')).toBe('127.0.0.1');
      expect(config.get('wslDistro')).toBe('Ubuntu');
      expect(config.get('credentialsSet')).toBe(false);
      expect(config.get('totalLaunches')).toBe(0);
    });

    it('should initialize preferences with defaults', () => {
      const prefs = config.getPreferences();
      expect(prefs.theme).toBe('dark');
      expect(prefs.fontSize).toBe(14);
      expect(prefs.autoStart).toBe(false);
      expect(prefs.minimizeToTray).toBe(false);
      expect(prefs.notifications).toBe(true);
    });

    it('should initialize window state with defaults', () => {
      const windowState = config.getWindowState();
      expect(windowState.width).toBe(1200);
      expect(windowState.height).toBe(800);
      expect(windowState.isMaximized).toBe(false);
    });
  });

  describe('persistence', () => {
    it('should persist values across instances', () => {
      config.set('wslUsername', 'testuser');
      config.set('bridgePort', 9000);

      // Create new instance with same temp directory
      const config2 = new ConfigStore({ cwd: tempDir });
      
      expect(config2.get('wslUsername')).toBe('testuser');
      expect(config2.get('bridgePort')).toBe(9000);
    });

    it('should persist complex objects', () => {
      const windowState = {
        width: 1920,
        height: 1080,
        x: 50,
        y: 50,
        isMaximized: true
      };

      config.saveWindowState(windowState);
      
      const config2 = new ConfigStore({ cwd: tempDir });
      const retrievedState = config2.getWindowState();

      expect(retrievedState).toEqual(windowState);
    });
  });

  describe('schema validation', () => {
    it('should reject bridgePort exceeding maximum', () => {
      expect(() => {
        config.set('bridgePort', 999999);
      }).toThrow();
    });

    it('should reject bridgePort below minimum', () => {
      expect(() => {
        config.set('bridgePort', 1023);
      }).toThrow();
    });

    it('should accept valid bridgePort', () => {
      expect(() => {
        config.set('bridgePort', 8080);
      }).not.toThrow();
      expect(config.get('bridgePort')).toBe(8080);
    });

    it('should reject invalid theme enum value', () => {
      expect(() => {
        config.set('preferences.theme', 'invalid');
      }).toThrow();
    });

    it('should accept valid theme enum values', () => {
      ['light', 'dark', 'system'].forEach(theme => {
        expect(() => {
          config.set('preferences.theme', theme);
        }).not.toThrow();
        expect(config.get('preferences.theme')).toBe(theme);
      });
    });

    it('should reject fontSize below minimum', () => {
      expect(() => {
        config.set('preferences.fontSize', 5);
      }).toThrow();
    });

    it('should reject fontSize above maximum', () => {
      expect(() => {
        config.set('preferences.fontSize', 50);
      }).toThrow();
    });

    it('should accept valid fontSize', () => {
      expect(() => {
        config.set('preferences.fontSize', 16);
      }).not.toThrow();
      expect(config.get('preferences.fontSize')).toBe(16);
    });
  });

  describe('isFirstRun and markSetupComplete', () => {
    it('should return true for isFirstRun initially', () => {
      expect(config.isFirstRun()).toBe(true);
    });

    it('should mark setup as complete', () => {
      config.markSetupComplete();

      expect(config.isFirstRun()).toBe(false);
      expect(config.get('setupCompleted')).toBe(true);
      expect(config.get('setupCompletedAt')).toBeDefined();
      expect(new Date(config.get('setupCompletedAt'))).toBeInstanceOf(Date);
    });

    it('should persist setup completion', () => {
      config.markSetupComplete();

      const config2 = new ConfigStore({ cwd: tempDir });
      expect(config2.isFirstRun()).toBe(false);
      expect(config2.get('setupCompleted')).toBe(true);
    });
  });

  describe('getWSLConfig and setWSLConfig', () => {
    it('should return WSL config with defaults', () => {
      const wslConfig = config.getWSLConfig();

      expect(wslConfig).toEqual({
        distro: 'Ubuntu',
        username: undefined,
        credentialsSet: false
      });
    });

    it('should set WSL username', () => {
      config.setWSLConfig({ username: 'testuser' });

      const wslConfig = config.getWSLConfig();
      expect(wslConfig.username).toBe('testuser');
    });

    it('should set WSL distro', () => {
      config.setWSLConfig({ distro: 'Debian' });

      const wslConfig = config.getWSLConfig();
      expect(wslConfig.distro).toBe('Debian');
    });

    it('should set credentialsSet flag', () => {
      config.setWSLConfig({ credentialsSet: true });

      const wslConfig = config.getWSLConfig();
      expect(wslConfig.credentialsSet).toBe(true);
    });

    it('should set multiple WSL config values', () => {
      config.setWSLConfig({
        distro: 'Debian',
        username: 'alice',
        credentialsSet: true
      });

      const wslConfig = config.getWSLConfig();
      expect(wslConfig).toEqual({
        distro: 'Debian',
        username: 'alice',
        credentialsSet: true
      });
    });
  });

  describe('getBridgeConfig', () => {
    it('should return bridge config with defaults', () => {
      const bridgeConfig = config.getBridgeConfig();

      expect(bridgeConfig).toEqual({
        host: '127.0.0.1',
        port: 8765
      });
    });

    it('should return updated bridge config', () => {
      config.set('bridgePort', 9000);
      config.set('bridgeHost', '0.0.0.0');

      const bridgeConfig = config.getBridgeConfig();
      expect(bridgeConfig).toEqual({
        host: '0.0.0.0',
        port: 9000
      });
    });
  });

  describe('preferences', () => {
    it('should get all preferences', () => {
      const prefs = config.getPreferences();

      expect(prefs).toHaveProperty('theme');
      expect(prefs).toHaveProperty('fontSize');
      expect(prefs).toHaveProperty('autoStart');
      expect(prefs).toHaveProperty('minimizeToTray');
      expect(prefs).toHaveProperty('notifications');
    });

    it('should set individual preference', () => {
      config.setPreference('theme', 'light');
      expect(config.get('preferences.theme')).toBe('light');

      config.setPreference('fontSize', 18);
      expect(config.get('preferences.fontSize')).toBe(18);

      config.setPreference('autoStart', true);
      expect(config.get('preferences.autoStart')).toBe(true);
    });

    it('should persist preferences', () => {
      config.setPreference('theme', 'system');
      config.setPreference('minimizeToTray', true);

      const config2 = new ConfigStore({ cwd: tempDir });
      expect(config2.get('preferences.theme')).toBe('system');
      expect(config2.get('preferences.minimizeToTray')).toBe(true);
    });
  });

  describe('window state', () => {
    it('should get window state', () => {
      const windowState = config.getWindowState();
      expect(windowState).toHaveProperty('width');
      expect(windowState).toHaveProperty('height');
      expect(windowState).toHaveProperty('isMaximized');
    });

    it('should save window state', () => {
      const state = {
        width: 1600,
        height: 900,
        x: 100,
        y: 200,
        isMaximized: true
      };

      config.saveWindowState(state);
      const retrieved = config.getWindowState();

      expect(retrieved).toEqual(state);
    });

    it('should persist window state', () => {
      const state = {
        width: 1920,
        height: 1080,
        x: 0,
        y: 0,
        isMaximized: false
      };

      config.saveWindowState(state);

      const config2 = new ConfigStore({ cwd: tempDir });
      const retrieved = config2.getWindowState();

      expect(retrieved).toEqual(state);
    });
  });

  describe('recordLaunch', () => {
    it('should record first launch', () => {
      config.recordLaunch();

      expect(config.get('totalLaunches')).toBe(1);
      expect(config.get('lastLaunch')).toBeDefined();
      expect(new Date(config.get('lastLaunch'))).toBeInstanceOf(Date);
    });

    it('should increment launch counter', () => {
      config.recordLaunch();
      config.recordLaunch();
      config.recordLaunch();

      expect(config.get('totalLaunches')).toBe(3);
    });

    it('should update lastLaunch timestamp', () => {
      config.recordLaunch();
      const firstLaunch = config.get('lastLaunch');

      // Wait a bit to ensure different timestamp
      const waitTime = 10;
      const start = Date.now();
      while (Date.now() - start < waitTime) {
        // busy wait
      }

      config.recordLaunch();
      const secondLaunch = config.get('lastLaunch');

      expect(secondLaunch).not.toBe(firstLaunch);
      expect(new Date(secondLaunch).getTime()).toBeGreaterThan(
        new Date(firstLaunch).getTime()
      );
    });

    it('should persist launch data', () => {
      config.recordLaunch();
      config.recordLaunch();

      const config2 = new ConfigStore({ cwd: tempDir });
      expect(config2.get('totalLaunches')).toBe(2);
    });
  });

  describe('basic operations', () => {
    it('should check if key exists', () => {
      expect(config.has('isFirstRun')).toBe(true);
      expect(config.has('nonexistent')).toBe(false);

      config.set('testKey', 'testValue');
      expect(config.has('testKey')).toBe(true);
    });

    it('should delete a key', () => {
      config.set('testKey', 'testValue');
      expect(config.has('testKey')).toBe(true);

      config.delete('testKey');
      expect(config.has('testKey')).toBe(false);
    });

    it('should clear all config', () => {
      config.set('testKey1', 'value1');
      config.set('testKey2', 'value2');

      config.clear();

      expect(config.has('testKey1')).toBe(false);
      expect(config.has('testKey2')).toBe(false);
      // Defaults should still be available from schema
      expect(config.get('bridgePort')).toBe(8765);
    });
  });

  describe('encryption', () => {
    it('should use encryption key', () => {
      const key = config.getOrCreateEncryptionKey();
      expect(key).toBeDefined();
      expect(typeof key).toBe('string');
      expect(key.length).toBe(64); // SHA-256 hex = 64 chars
    });

    it('should generate consistent encryption key', () => {
      const key1 = config.getOrCreateEncryptionKey();
      const key2 = config.getOrCreateEncryptionKey();
      expect(key1).toBe(key2);
    });
  });

  describe('claudeSettings', () => {
    it('should have default Claude settings', () => {
      const claudeSettings = config.get('claudeSettings');
      expect(claudeSettings.workspacePath).toBe('~/claude-workspace');
      expect(claudeSettings.autoSave).toBe(true);
      expect(claudeSettings.maxHistorySize).toBe(1000);
    });

    it('should update Claude settings', () => {
      config.set('claudeSettings.workspacePath', '/custom/path');
      config.set('claudeSettings.maxHistorySize', 5000);

      expect(config.get('claudeSettings.workspacePath')).toBe('/custom/path');
      expect(config.get('claudeSettings.maxHistorySize')).toBe(5000);
    });
  });
});

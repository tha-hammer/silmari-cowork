'use strict';

const { ipcMain } = require('electron');
const { IPC_CHANNELS } = require('../common/events');
const { WSL_EVENTS } = require('../common/events');
const { BRIDGE_EVENTS } = require('../common/events');

/**
 * Register IPC handlers for the setup wizard (first-run).
 * Forwards WSL install and bootstrap progress to renderer as 'setup-progress'.
 *
 * @param {Electron.BrowserWindow} mainWindow - Main window (for webContents.send)
 * @param {import('./config-store')} config - ConfigStore instance
 * @param {import('./wsl-manager')} wslManager - WSLManager instance
 */
function registerSetupHandlers(mainWindow, config, wslManager) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const send = (channel, ...args) => {
    if (mainWindow.webContents && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, ...args);
    }
  };

  wslManager.on(WSL_EVENTS.INSTALL_PROGRESS, (payload) => {
    const data = typeof payload === 'string' ? { message: payload } : { ...payload };
    send('setup-progress', { stage: 'wsl2', ...data });
  });
  wslManager.on(WSL_EVENTS.BOOTSTRAP_PROGRESS, (payload) => {
    const data = typeof payload === 'string' ? { output: payload } : { ...payload };
    send('setup-progress', { stage: 'bootstrap', ...data });
  });

  ipcMain.handle(IPC_CHANNELS.SETUP_CHECK_SYSTEM, async () => {
    const wslInstalled = await wslManager.isWSLInstalled();
    const wsl2Enabled = await wslManager.isWSL2Enabled();
    return {
      wslInstalled,
      wsl2Enabled,
      rebootRequired: false
    };
  });

  ipcMain.handle(IPC_CHANNELS.SETUP_INSTALL_WSL2, async () => {
    await wslManager.installWSL2();
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.SETUP_INSTALL_UBUNTU, async () => {
    await wslManager.installUbuntu();
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.SETUP_CREATE_USER, async (event, username, password) => {
    const { distro } = config.getWSLConfig();
    await wslManager.createWSLUser(distro, username, password);
    config.setWSLConfig({ username, credentialsSet: true });
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.SETUP_BOOTSTRAP, async () => {
    const { distro, username } = config.getWSLConfig();
    await wslManager.bootstrapEnvironment(distro, username);
    return { success: true };
  });
}

/**
 * Register IPC handlers for config (preferences).
 * Sends 'preference-updated' to renderer when a preference is set.
 *
 * @param {Electron.BrowserWindow} mainWindow - Main window
 * @param {import('./config-store')} config - ConfigStore instance
 */
function registerConfigHandlers(mainWindow, config) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const send = (channel, ...args) => {
    if (mainWindow.webContents && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, ...args);
    }
  };

  ipcMain.handle(IPC_CHANNELS.CONFIG_GET_PREFERENCES, () => {
    return config.getPreferences();
  });

  ipcMain.handle(IPC_CHANNELS.CONFIG_SET_PREFERENCE, (event, key, value) => {
    config.setPreference(key, value);
    send('preference-updated', { key, value });
  });
}

/**
 * Register IPC handlers for Claude bridge and forward bridge events to renderer.
 *
 * @param {Electron.BrowserWindow} mainWindow - Main window
 * @param {import('./claude-bridge')} claudeBridge - ClaudeBridge instance
 */
function registerClaudeHandlers(mainWindow, claudeBridge) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const send = (channel, ...args) => {
    if (mainWindow.webContents && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, ...args);
    }
  };

  claudeBridge.on('claude-event', (payload) => {
    send('claude-event', payload);
  });
  claudeBridge.on(BRIDGE_EVENTS.CONNECTED, () => {
    send('claude-status', { connected: true });
  });
  claudeBridge.on(BRIDGE_EVENTS.DISCONNECTED, () => {
    send('claude-status', { connected: false });
  });

  ipcMain.handle(IPC_CHANNELS.CLAUDE_EXECUTE, async (event, command, args = {}) => {
    try {
      const result = await claudeBridge.sendCommand(command, args || {});
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.CLAUDE_STATUS, () => {
    return { connected: claudeBridge.connected };
  });

  ipcMain.handle(IPC_CHANNELS.CLAUDE_PING, async () => {
    const alive = await claudeBridge.ping();
    return { alive };
  });
}

/**
 * Register IPC handlers for window controls (minimize, maximize, close).
 *
 * @param {Electron.BrowserWindow} mainWindow - Main window to control
 */
function registerWindowHandlers(mainWindow) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  ipcMain.handle(IPC_CHANNELS.WINDOW_MINIMIZE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_CLOSE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  });
}

module.exports = {
  registerSetupHandlers,
  registerConfigHandlers,
  registerClaudeHandlers,
  registerWindowHandlers
};

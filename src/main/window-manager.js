'use strict';

const { BrowserWindow } = require('electron');
const path = require('path');

const DEFAULTS = {
  width: 1200,
  height: 800
};

/**
 * Creates the main application window using saved state from config.
 * Shows window on ready-to-show; saves state on close.
 *
 * @param {object} config - ConfigStore instance with getWindowState() and saveWindowState(state)
 * @returns {Electron.BrowserWindow}
 */
function createMainWindow(config) {
  const windowState = config.getWindowState() || {};
  const width = windowState.width || DEFAULTS.width;
  const height = windowState.height || DEFAULTS.height;
  const preloadPath = path.join(__dirname, '../preload/preload.js');
  const window = new BrowserWindow({
    width,
    height,
    x: windowState.x,
    y: windowState.y,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: preloadPath
    }
  });

  window.loadFile(path.join(__dirname, '../renderer/index.html'));

  window.once('ready-to-show', () => {
    if (windowState.isMaximized) {
      window.maximize();
    }
    window.show();
  });

  window.on('close', () => {
    saveWindowState(window, config);
  });

  return window;
}

/**
 * Persists window bounds and maximized state to config.
 *
 * @param {Electron.BrowserWindow} window
 * @param {object} config - ConfigStore with saveWindowState(state)
 */
function saveWindowState(window, config) {
  if (window.isDestroyed()) return;
  const bounds = window.getBounds();
  config.saveWindowState({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    isMaximized: window.isMaximized()
  });
}

module.exports = {
  createMainWindow,
  saveWindowState
};

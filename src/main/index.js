'use strict';

const { app, ipcMain } = require('electron');
const ConfigStore = require('./config-store');
const windowManager = require('./window-manager');
const WSLManager = require('./wsl-manager');
const {
  registerSetupHandlers,
  registerConfigHandlers,
  registerWindowHandlers
} = require('./ipc-handlers');
const { IPC_CHANNELS } = require('../common/events');

let mainWindow = null;
let config = null;
let wslManager = null;

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(onReady);

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

function onReady() {
  config = new ConfigStore();
  config.recordLaunch();

  mainWindow = windowManager.createMainWindow(config);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  wslManager = new WSLManager();
  registerSetupHandlers(mainWindow, config, wslManager);
  registerConfigHandlers(mainWindow, config);
  registerWindowHandlers(mainWindow);

  if (config.isFirstRun()) {
    ipcMain.once(IPC_CHANNELS.SETUP_COMPLETE, () => {
      config.markSetupComplete();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('show-main-interface');
      }
    });
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('show-setup-wizard');
    });
  } else {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('show-main-interface');
    });
  }
}

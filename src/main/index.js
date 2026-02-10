'use strict';

const { app } = require('electron');
const ConfigStore = require('./config-store');
const windowManager = require('./window-manager');

let mainWindow = null;
let config = null;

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

  if (config.isFirstRun()) {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('show-setup-wizard');
    });
  } else {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('show-main-interface');
    });
  }
}

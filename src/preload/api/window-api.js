'use strict';

/**
 * Window API - exposed to renderer via contextBridge.
 * Window control requests to main process. No Node/Electron leakage.
 */
const { ipcRenderer } = require('electron');
const { IPC_CHANNELS } = require('../../common/events');

function createWindowAPI() {
  return {
    minimize() {
      return ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MINIMIZE);
    },

    maximize() {
      return ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MAXIMIZE);
    },

    close() {
      return ipcRenderer.invoke(IPC_CHANNELS.WINDOW_CLOSE);
    }
  };
}

module.exports = createWindowAPI;

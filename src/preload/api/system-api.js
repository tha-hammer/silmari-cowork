'use strict';

/**
 * System API - exposed to renderer via contextBridge for setup wizard.
 * System check, WSL install, user creation, bootstrap; setup progress listener. No Node/Electron leakage.
 */
const { ipcRenderer } = require('electron');
const { IPC_CHANNELS } = require('../../common/events');

function createSystemAPI() {
  return {
    checkSystem() {
      return ipcRenderer.invoke(IPC_CHANNELS.SETUP_CHECK_SYSTEM);
    },

    installWSL2() {
      return ipcRenderer.invoke(IPC_CHANNELS.SETUP_INSTALL_WSL2);
    },

    installUbuntu() {
      return ipcRenderer.invoke(IPC_CHANNELS.SETUP_INSTALL_UBUNTU);
    },

    createUser(username, password) {
      return ipcRenderer.invoke(IPC_CHANNELS.SETUP_CREATE_USER, username, password);
    },

    bootstrap() {
      return ipcRenderer.invoke(IPC_CHANNELS.SETUP_BOOTSTRAP);
    },

    onSetupProgress(callback) {
      const fn = (event, data) => callback(data);
      ipcRenderer.on('setup-progress', fn);
      return () => ipcRenderer.removeListener('setup-progress', fn);
    },

    completeSetup() {
      ipcRenderer.send(IPC_CHANNELS.SETUP_COMPLETE);
    }
  };
}

module.exports = createSystemAPI;

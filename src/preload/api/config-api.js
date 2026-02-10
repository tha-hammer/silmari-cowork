'use strict';

/**
 * Config API - exposed to renderer via contextBridge.
 * Preferences get/set and preference-updated listener. No Node/Electron leakage.
 */
const { ipcRenderer } = require('electron');
const { IPC_CHANNELS } = require('../../common/events');

function createConfigAPI() {
  return {
    getPreferences() {
      return ipcRenderer.invoke(IPC_CHANNELS.CONFIG_GET_PREFERENCES);
    },

    setPreference(key, value) {
      return ipcRenderer.invoke(IPC_CHANNELS.CONFIG_SET_PREFERENCE, key, value);
    },

    onPreferenceUpdated(callback) {
      const fn = (event, data) => callback(data);
      ipcRenderer.on('preference-updated', fn);
      return () => ipcRenderer.removeListener('preference-updated', fn);
    }
  };
}

module.exports = createConfigAPI;

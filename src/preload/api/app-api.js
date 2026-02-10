'use strict';

/**
 * App API - exposed to renderer for lifecycle UI events from main.
 * Only allows subscribing to show-setup-wizard and show-main-interface. No Node leakage.
 */
const { ipcRenderer } = require('electron');

const ALLOWED_CHANNELS = ['show-setup-wizard', 'show-main-interface'];

function createAppAPI() {
  return {
    on(channel, callback) {
      if (!ALLOWED_CHANNELS.includes(channel) || typeof callback !== 'function') {
        return () => {};
      }
      ipcRenderer.on(channel, callback);
      return () => ipcRenderer.removeListener(channel, callback);
    }
  };
}

module.exports = createAppAPI;

'use strict';

/**
 * Claude API - exposed to renderer via contextBridge.
 * All methods delegate to main process via IPC. No Node/Electron leakage.
 */
const { ipcRenderer } = require('electron');
const { IPC_CHANNELS } = require('../../common/events');

function createClaudeAPI() {
  return {
    execute(command, args = {}) {
      return ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_EXECUTE, command, args);
    },

    getStatus() {
      return ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_STATUS);
    },

    ping() {
      return ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_PING);
    },

    onEvent(callback) {
      const fn = (event, data) => callback(data);
      ipcRenderer.on('claude-event', fn);
      return () => ipcRenderer.removeListener('claude-event', fn);
    },

    onStatusChange(callback) {
      const fn = (event, data) => callback(data);
      ipcRenderer.on('claude-status', fn);
      return () => ipcRenderer.removeListener('claude-status', fn);
    }
  };
}

module.exports = createClaudeAPI;

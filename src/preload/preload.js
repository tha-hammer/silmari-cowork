const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('claudeAPI', {});
contextBridge.exposeInMainWorld('configAPI', {});
contextBridge.exposeInMainWorld('systemAPI', {});

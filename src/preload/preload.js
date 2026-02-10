'use strict';

const { contextBridge } = require('electron');
const createAppAPI = require('./api/app-api');
const createClaudeAPI = require('./api/claude-api');
const createConfigAPI = require('./api/config-api');
const createSystemAPI = require('./api/system-api');
const createWindowAPI = require('./api/window-api');

contextBridge.exposeInMainWorld('appAPI', createAppAPI());
contextBridge.exposeInMainWorld('claudeAPI', createClaudeAPI());
contextBridge.exposeInMainWorld('configAPI', createConfigAPI());
contextBridge.exposeInMainWorld('systemAPI', createSystemAPI());
contextBridge.exposeInMainWorld('windowAPI', createWindowAPI());

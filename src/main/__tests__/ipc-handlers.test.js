'use strict';

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() }
}));

const { ipcMain } = require('electron');
const { IPC_CHANNELS } = require('../../common/events');
const { WSL_EVENTS } = require('../../common/events');
const { BRIDGE_EVENTS } = require('../../common/events');

describe('ipc-handlers', () => {
  let mainWindow;
  let mockConfig;
  let mockWslManager;
  let mockClaudeBridge;

  beforeEach(() => {
    mainWindow = {
      isDestroyed: () => false,
      webContents: { send: jest.fn() }
    };
    mockConfig = {
      getWSLConfig: jest.fn(() => ({ distro: 'Ubuntu', username: 'user', credentialsSet: false })),
      getPreferences: jest.fn(() => ({ theme: 'dark', fontSize: 14 })),
      setPreference: jest.fn(),
      setWSLConfig: jest.fn()
    };
    mockWslManager = {
      isWSLInstalled: jest.fn().mockResolvedValue(true),
      isWSL2Enabled: jest.fn().mockResolvedValue(true),
      installWSL2: jest.fn().mockResolvedValue(undefined),
      installUbuntu: jest.fn().mockResolvedValue(undefined),
      createWSLUser: jest.fn().mockResolvedValue(undefined),
      bootstrapEnvironment: jest.fn().mockResolvedValue(undefined),
      on: jest.fn()
    };
    mockClaudeBridge = {
      connected: true,
      sendCommand: jest.fn().mockResolvedValue({ result: 'ok' }),
      ping: jest.fn().mockResolvedValue(true),
      on: jest.fn()
    };

    jest.clearAllMocks();
  });

  describe('registerSetupHandlers', () => {
    let registerSetupHandlers;

    beforeEach(() => {
      const mod = require('../ipc-handlers');
      registerSetupHandlers = mod.registerSetupHandlers;
    });

    it('registers setup:checkSystem handler', async () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.SETUP_CHECK_SYSTEM);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      const result = await invoke(null);
      expect(mockWslManager.isWSLInstalled).toHaveBeenCalled();
      expect(mockWslManager.isWSL2Enabled).toHaveBeenCalled();
      expect(result).toMatchObject({
        wslInstalled: true,
        wsl2Enabled: true
      });
    });

    it('registers setup:installWSL2 handler', async () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.SETUP_INSTALL_WSL2);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      await invoke(null);
      expect(mockWslManager.installWSL2).toHaveBeenCalled();
    });

    it('registers setup:installUbuntu handler', async () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.SETUP_INSTALL_UBUNTU);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      await invoke(null);
      expect(mockWslManager.installUbuntu).toHaveBeenCalled();
    });

    it('registers setup:createUser handler', async () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.SETUP_CREATE_USER);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      await invoke(null, 'myuser', 'mypass');
      expect(mockWslManager.createWSLUser).toHaveBeenCalledWith('Ubuntu', 'myuser', 'mypass');
      expect(mockConfig.setWSLConfig).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'myuser', credentialsSet: true })
      );
    });

    it('registers setup:bootstrap handler', async () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.SETUP_BOOTSTRAP);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      await invoke(null);
      expect(mockWslManager.bootstrapEnvironment).toHaveBeenCalledWith('Ubuntu', 'user');
    });

    it('forwards WSL install-progress and bootstrap-progress to renderer as setup-progress', () => {
      registerSetupHandlers(mainWindow, mockConfig, mockWslManager);

      expect(mockWslManager.on).toHaveBeenCalledWith(WSL_EVENTS.INSTALL_PROGRESS, expect.any(Function));
      expect(mockWslManager.on).toHaveBeenCalledWith(WSL_EVENTS.BOOTSTRAP_PROGRESS, expect.any(Function));

      const installCb = mockWslManager.on.mock.calls.find(c => c[0] === WSL_EVENTS.INSTALL_PROGRESS)[1];
      installCb({ message: 'Installing...' });
      expect(mainWindow.webContents.send).toHaveBeenCalledWith('setup-progress', {
        stage: 'wsl2',
        message: 'Installing...'
      });

      const bootstrapCb = mockWslManager.on.mock.calls.find(c => c[0] === WSL_EVENTS.BOOTSTRAP_PROGRESS)[1];
      bootstrapCb({ output: 'Running...' });
      expect(mainWindow.webContents.send).toHaveBeenCalledWith('setup-progress', {
        stage: 'bootstrap',
        output: 'Running...'
      });
    });
  });

  describe('registerConfigHandlers', () => {
    let registerConfigHandlers;

    beforeEach(() => {
      const mod = require('../ipc-handlers');
      registerConfigHandlers = mod.registerConfigHandlers;
    });

    it('registers config:getPreferences handler', async () => {
      registerConfigHandlers(mainWindow, mockConfig);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CONFIG_GET_PREFERENCES);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      const result = await invoke(null);
      expect(mockConfig.getPreferences).toHaveBeenCalled();
      expect(result).toEqual({ theme: 'dark', fontSize: 14 });
    });

    it('registers config:setPreference handler and sends preference-updated', async () => {
      registerConfigHandlers(mainWindow, mockConfig);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CONFIG_SET_PREFERENCE);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      await invoke(null, 'theme', 'light');
      expect(mockConfig.setPreference).toHaveBeenCalledWith('theme', 'light');
      expect(mainWindow.webContents.send).toHaveBeenCalledWith('preference-updated', {
        key: 'theme',
        value: 'light'
      });
    });
  });

  describe('registerClaudeHandlers', () => {
    let registerClaudeHandlers;

    beforeEach(() => {
      const mod = require('../ipc-handlers');
      registerClaudeHandlers = mod.registerClaudeHandlers;
    });

    it('registers claude:execute handler', async () => {
      registerClaudeHandlers(mainWindow, mockClaudeBridge);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CLAUDE_EXECUTE);
      expect(handler).toBeDefined();

      const invoke = handler[1];
      const result = await invoke(null, 'chat', { message: 'hello' });
      expect(mockClaudeBridge.sendCommand).toHaveBeenCalledWith('chat', { message: 'hello' });
      expect(result).toEqual({ success: true, result: { result: 'ok' } });
    });

    it('claude:execute returns success: false on error', async () => {
      mockClaudeBridge.sendCommand.mockRejectedValue(new Error('Bridge error'));
      registerClaudeHandlers(mainWindow, mockClaudeBridge);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CLAUDE_EXECUTE);
      const result = await handler[1](null, 'chat', {});
      expect(result).toEqual({ success: false, error: 'Bridge error' });
    });

    it('registers claude:status handler', async () => {
      registerClaudeHandlers(mainWindow, mockClaudeBridge);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CLAUDE_STATUS);
      expect(handler).toBeDefined();

      const result = await handler[1](null);
      expect(result).toEqual({ connected: true });
    });

    it('registers claude:ping handler', async () => {
      registerClaudeHandlers(mainWindow, mockClaudeBridge);

      const handler = ipcMain.handle.mock.calls.find(c => c[0] === IPC_CHANNELS.CLAUDE_PING);
      expect(handler).toBeDefined();

      const result = await handler[1](null);
      expect(mockClaudeBridge.ping).toHaveBeenCalled();
      expect(result).toEqual({ alive: true });
    });

    it('forwards bridge claude-event and status to renderer', () => {
      registerClaudeHandlers(mainWindow, mockClaudeBridge);

      expect(mockClaudeBridge.on).toHaveBeenCalledWith('claude-event', expect.any(Function));
      expect(mockClaudeBridge.on).toHaveBeenCalledWith(BRIDGE_EVENTS.CONNECTED, expect.any(Function));
      expect(mockClaudeBridge.on).toHaveBeenCalledWith(BRIDGE_EVENTS.DISCONNECTED, expect.any(Function));

      const eventCb = mockClaudeBridge.on.mock.calls.find(c => c[0] === 'claude-event')?.[1];
      if (eventCb) {
        eventCb({ event: 'progress', data: {} });
        expect(mainWindow.webContents.send).toHaveBeenCalledWith('claude-event', {
          event: 'progress',
          data: {}
        });
      }

      const connectedCb = mockClaudeBridge.on.mock.calls.find(c => c[0] === BRIDGE_EVENTS.CONNECTED)?.[1];
      if (connectedCb) {
        connectedCb();
        expect(mainWindow.webContents.send).toHaveBeenCalledWith('claude-status', { connected: true });
      }
    });
  });
});

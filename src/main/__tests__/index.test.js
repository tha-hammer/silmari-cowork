'use strict';

describe('main process bootstrap', () => {
  it('has required electron and path modules', () => {
    expect(require('electron')).toBeDefined();
    expect(require('path')).toBeDefined();
  });
});

describe('main process entry (index.js)', () => {
  let mockApp;
  let mockConfig;
  let mockWindow;
  let createMainWindowFn;
  let mockIpcMainOnce;

  beforeEach(() => {
    createMainWindowFn = jest.fn();
    mockWindow = {
      on: jest.fn(),
      isDestroyed: jest.fn(() => false),
      webContents: {
        send: jest.fn(),
        once: jest.fn((event, cb) => {
          if (event === 'did-finish-load') setImmediate(cb);
        })
      }
    };
    createMainWindowFn.mockReturnValue(mockWindow);

    mockConfig = {
      recordLaunch: jest.fn(),
      getWindowState: jest.fn(() => ({ width: 1200, height: 800 })),
      getWSLConfig: jest.fn(() => ({ distro: 'Ubuntu', username: 'user', credentialsSet: false })),
      saveWindowState: jest.fn(),
      isFirstRun: jest.fn(),
      markSetupComplete: jest.fn()
    };

    const ConfigStore = jest.fn(() => mockConfig);
    const mockWslManager = {
      on: jest.fn(),
      isWSLInstalled: jest.fn(),
      isWSL2Enabled: jest.fn(),
      installWSL2: jest.fn(),
      createWSLUser: jest.fn(),
      bootstrapEnvironment: jest.fn()
    };

    mockApp = {
      requestSingleInstanceLock: jest.fn(() => true),
      on: jest.fn(),
      whenReady: jest.fn(() => ({
        then: (cb) => {
          setImmediate(cb);
          return { catch: () => ({}) };
        }
      })),
      quit: jest.fn()
    };

    jest.resetModules();
    mockIpcMainOnce = jest.fn();
    jest.doMock('electron', () => ({
      app: mockApp,
      ipcMain: { handle: jest.fn(), once: mockIpcMainOnce }
    }));
    jest.doMock('../config-store', () => ConfigStore);
    jest.doMock('../window-manager', () => ({ createMainWindow: createMainWindowFn }));
    jest.doMock('../wsl-manager', () => jest.fn(() => mockWslManager));
  });

  afterEach(() => {
    jest.dontMock('electron');
    jest.dontMock('../config-store');
    jest.dontMock('../window-manager');
    jest.dontMock('../wsl-manager');
  });

  it('initializes config, records launch, creates window via window-manager', (done) => {
    mockConfig.isFirstRun.mockReturnValue(false);

    require('../index');

    setImmediate(() => {
      expect(mockConfig.recordLaunch).toHaveBeenCalled();
      expect(createMainWindowFn).toHaveBeenCalledWith(mockConfig);
      expect(mockWindow.on).toHaveBeenCalledWith('closed', expect.any(Function));
      done();
    });
  });

  it('sends show-setup-wizard when config.isFirstRun() is true', (done) => {
    mockConfig.isFirstRun.mockReturnValue(true);

    require('../index');

    setImmediate(() => {
      setImmediate(() => {
        expect(mockWindow.webContents.send).toHaveBeenCalledWith('show-setup-wizard');
        done();
      });
    });
  });

  it('sends show-main-interface when config.isFirstRun() is false', (done) => {
    mockConfig.isFirstRun.mockReturnValue(false);

    require('../index');

    setImmediate(() => {
      setImmediate(() => {
        expect(mockWindow.webContents.send).toHaveBeenCalledWith('show-main-interface');
        done();
      });
    });
  });

  it('on setup-complete marks config and sends show-main-interface', (done) => {
    mockConfig.isFirstRun.mockReturnValue(true);
    const { IPC_CHANNELS } = require('../../common/events');

    require('../index');

    setImmediate(() => {
      const onceCalls = mockIpcMainOnce.mock.calls;
      const setupCompleteCall = onceCalls.find(c => c[0] === IPC_CHANNELS.SETUP_COMPLETE);
      expect(setupCompleteCall).toBeDefined();
      const callback = setupCompleteCall[1];
      callback();
      expect(mockConfig.markSetupComplete).toHaveBeenCalled();
      setImmediate(() => {
        expect(mockWindow.webContents.send).toHaveBeenCalledWith('show-setup-wizard');
        expect(mockWindow.webContents.send).toHaveBeenCalledWith('show-main-interface');
        done();
      });
    });
  });
});

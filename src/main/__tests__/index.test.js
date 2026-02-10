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

  beforeEach(() => {
    createMainWindowFn = jest.fn();
    mockWindow = {
      on: jest.fn(),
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
      saveWindowState: jest.fn(),
      isFirstRun: jest.fn()
    };

    const ConfigStore = jest.fn(() => mockConfig);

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
    jest.doMock('electron', () => ({ app: mockApp }));
    jest.doMock('../config-store', () => ConfigStore);
    jest.doMock('../window-manager', () => ({ createMainWindow: createMainWindowFn }));
  });

  afterEach(() => {
    jest.dontMock('electron');
    jest.dontMock('../config-store');
    jest.dontMock('../window-manager');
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
});

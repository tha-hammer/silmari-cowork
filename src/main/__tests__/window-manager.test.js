'use strict';

const path = require('path');

const mockWindow = {
  getBounds: jest.fn(() => ({ width: 1000, height: 700, x: 50, y: 60 })),
  isMaximized: jest.fn(() => false),
  isDestroyed: jest.fn(() => false),
  on: jest.fn(),
  once: jest.fn(),
  loadFile: jest.fn(),
  setMenu: jest.fn(),
  show: jest.fn(),
  maximize: jest.fn()
};

const mockBrowserWindow = jest.fn(() => mockWindow);

jest.mock('electron', () => ({
  BrowserWindow: mockBrowserWindow
}));

const windowManager = require('../window-manager');

describe('window-manager', () => {
  let mockConfig;

  beforeEach(() => {
    jest.clearAllMocks();
    mockWindow.isDestroyed.mockReturnValue(false);
    mockConfig = {
      getWindowState: jest.fn(() => ({
        width: 1200,
        height: 800,
        x: 100,
        y: 50,
        isMaximized: false
      })),
      saveWindowState: jest.fn()
    };
  });

  describe('createMainWindow', () => {
    it('creates a BrowserWindow with options from config getWindowState', () => {
      windowManager.createMainWindow(mockConfig);
      expect(mockConfig.getWindowState).toHaveBeenCalled();
      expect(mockBrowserWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          width: 1200,
          height: 800,
          x: 100,
          y: 50,
          show: false,
          webPreferences: expect.objectContaining({
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            preload: path.join(__dirname, '../../preload/preload.js')
          })
        })
      );
    });

    it('uses default dimensions when windowState has no width/height', () => {
      mockConfig.getWindowState.mockReturnValue({});
      windowManager.createMainWindow(mockConfig);
      expect(mockBrowserWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          width: 1200,
          height: 800
        })
      );
    });

    it('loads renderer index.html', () => {
      windowManager.createMainWindow(mockConfig);
      expect(mockWindow.loadFile).toHaveBeenCalledWith(
        path.join(__dirname, '../../renderer/index.html')
      );
    });

    it('shows window on ready-to-show and maximizes if state isMaximized', () => {
      mockConfig.getWindowState.mockReturnValue({
        width: 1200,
        height: 800,
        isMaximized: true
      });
      windowManager.createMainWindow(mockConfig);
      const onceCb = mockWindow.once.mock.calls.find(
        (c) => c[0] === 'ready-to-show'
      );
      expect(onceCb).toBeDefined();
      onceCb[1]();
      expect(mockWindow.maximize).toHaveBeenCalled();
      expect(mockWindow.show).toHaveBeenCalled();
    });

    it('shows window on ready-to-show without maximize when not maximized', () => {
      windowManager.createMainWindow(mockConfig);
      const onceCb = mockWindow.once.mock.calls.find(
        (c) => c[0] === 'ready-to-show'
      );
      onceCb[1]();
      expect(mockWindow.maximize).not.toHaveBeenCalled();
      expect(mockWindow.show).toHaveBeenCalled();
    });

    it('saves window state on close', () => {
      windowManager.createMainWindow(mockConfig);
      const closeCb = mockWindow.on.mock.calls.find((c) => c[0] === 'close')[1];
      closeCb();
      expect(mockWindow.getBounds).toHaveBeenCalled();
      expect(mockConfig.saveWindowState).toHaveBeenCalledWith({
        width: 1000,
        height: 700,
        x: 50,
        y: 60,
        isMaximized: false
      });
    });

    it('does not save window state on close if window is destroyed', () => {
      mockWindow.isDestroyed.mockReturnValue(true);
      windowManager.createMainWindow(mockConfig);
      mockWindow.isDestroyed.mockReturnValue(true);
      const closeCb = mockWindow.on.mock.calls.find((c) => c[0] === 'close')[1];
      closeCb();
      expect(mockConfig.saveWindowState).not.toHaveBeenCalled();
    });
  });

  describe('saveWindowState', () => {
    it('saves bounds and isMaximized to config', () => {
      windowManager.saveWindowState(mockWindow, mockConfig);
      expect(mockWindow.getBounds).toHaveBeenCalled();
      expect(mockWindow.isMaximized).toHaveBeenCalled();
      expect(mockConfig.saveWindowState).toHaveBeenCalledWith({
        width: 1000,
        height: 700,
        x: 50,
        y: 60,
        isMaximized: false
      });
    });

    it('does nothing if window is destroyed', () => {
      mockWindow.isDestroyed.mockReturnValue(true);
      windowManager.saveWindowState(mockWindow, mockConfig);
      expect(mockConfig.saveWindowState).not.toHaveBeenCalled();
    });
  });
});

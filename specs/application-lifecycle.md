# Application Lifecycle Specification

## Overview

The application lifecycle encompasses all stages from initial launch through normal operation to graceful shutdown, including first-run setup, state management, and error recovery.

## Lifecycle Stages

```mermaid
stateDiagram-v2
    [*] --> Starting
    Starting --> FirstRunCheck
    
    FirstRunCheck --> SetupWizard: isFirstRun = true
    FirstRunCheck --> NormalStartup: isFirstRun = false
    
    SetupWizard --> WSL2Installation
    WSL2Installation --> UserCreation
    UserCreation --> EnvironmentBootstrap
    EnvironmentBootstrap --> SetupComplete
    SetupComplete --> Running
    
    NormalStartup --> WSL2Check
    WSL2Check --> BridgeConnection
    BridgeConnection --> Running
    
    Running --> Paused: Minimize
    Paused --> Running: Restore
    
    Running --> Shutdown: User Exit
    Paused --> Shutdown: User Exit
    
    Shutdown --> Cleanup
    Cleanup --> [*]
    
    Running --> Error: Exception
    Error --> Recovery: Recoverable
    Error --> Shutdown: Fatal
    Recovery --> Running
```

## Stage Details

### 1. Application Starting

**Entry Point**: `main/index.js`

```javascript
// main/index.js
const { app, BrowserWindow } = require('electron');
const ConfigStore = require('./config-store');
const WSLManager = require('./wsl-manager');
const ClaudeBridge = require('./claude-bridge');

let mainWindow = null;
let config = null;
let wslManager = null;
let claudeBridge = null;

// Ensure single instance
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  // Another instance is running
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  
  // This is the primary instance
  app.whenReady().then(onReady);
}

async function onReady() {
  try {
    // Initialize configuration
    config = new ConfigStore();
    config.recordLaunch();
    
    // Create main window
    mainWindow = createMainWindow();
    
    // Check first run
    if (config.isFirstRun()) {
      await startFirstRunFlow();
    } else {
      await startNormalFlow();
    }
    
  } catch (error) {
    console.error('Application startup error:', error);
    handleFatalError(error);
  }
}

function createMainWindow() {
  const windowState = config.getWindowState();
  
  const window = new BrowserWindow({
    width: windowState.width || 1200,
    height: windowState.height || 800,
    x: windowState.x,
    y: windowState.y,
    show: false, // Show when ready
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, '../preload/preload.js')
    }
  });
  
  // Load UI
  window.loadFile(path.join(__dirname, '../renderer/index.html'));
  
  // Show when ready
  window.once('ready-to-show', () => {
    if (windowState.isMaximized) {
      window.maximize();
    }
    window.show();
  });
  
  // Save state on close
  window.on('close', () => {
    saveWindowState(window);
  });
  
  return window;
}
```

### 2. First-Run Flow

**Purpose**: Initial setup and WSL2 provisioning

```javascript
async function startFirstRunFlow() {
  console.log('Starting first-run setup...');
  
  // Show setup wizard UI
  mainWindow.webContents.send('show-setup-wizard');
  
  // Initialize WSL Manager
  wslManager = new WSLManager();
  
  // Setup event listeners for progress updates
  setupFirstRunEventListeners();
  
  // Wait for setup completion (driven by user interactions)
  return new Promise((resolve, reject) => {
    ipcMain.once('setup-complete', async () => {
      try {
        // Mark setup as complete
        config.markSetupComplete();
        
        // Transition to normal operation
        await startNormalFlow();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
    
    ipcMain.once('setup-cancelled', () => {
      reject(new Error('Setup cancelled by user'));
      app.quit();
    });
  });
}

function setupFirstRunEventListeners() {
  // System check
  ipcMain.handle('setup:checkSystem', async () => {
    const isWSLInstalled = await wslManager.isWSLInstalled();
    const isWSL2Enabled = await wslManager.isWSL2Enabled();
    
    return {
      wslInstalled: isWSLInstalled,
      wsl2Enabled: isWSL2Enabled,
      rebootRequired: false
    };
  });
  
  // Install WSL2
  ipcMain.handle('setup:installWSL2', async () => {
    wslManager.on('install-progress', (message) => {
      mainWindow.webContents.send('setup-progress', {
        stage: 'wsl2',
        message
      });
    });
    
    await wslManager.installWSL2();
    return { success: true };
  });
  
  // Create user
  ipcMain.handle('setup:createUser', async (event, username, password) => {
    const distroName = config.get('wslDistro');
    await wslManager.createWSLUser(distroName, username, password);
    
    config.setWSLConfig({
      username,
      credentialsSet: true
    });
    
    return { success: true };
  });
  
  // Bootstrap environment
  ipcMain.handle('setup:bootstrap', async () => {
    wslManager.on('bootstrap-progress', (message) => {
      mainWindow.webContents.send('setup-progress', {
        stage: 'bootstrap',
        message
      });
    });
    
    const distroName = config.get('wslDistro');
    const username = config.get('wslUsername');
    
    await wslManager.bootstrapEnvironment(distroName, username);
    return { success: true };
  });
}
```

### 3. Normal Startup Flow

**Purpose**: Standard application launch after setup is complete

```javascript
async function startNormalFlow() {
  console.log('Starting normal application flow...');
  
  try {
    // Step 1: Initialize WSL Manager
    wslManager = new WSLManager();
    
    // Step 2: Verify WSL2 health
    const wslConfig = config.getWSLConfig();
    const isHealthy = await wslManager.checkDistributionHealth(wslConfig.distro);
    
    if (!isHealthy) {
      console.warn('WSL2 distribution unhealthy, attempting recovery...');
      await wslManager.recoverDistribution(wslConfig.distro);
    }
    
    // Step 3: Start Claude Bridge Server in WSL2
    await startBridgeServer();
    
    // Step 4: Connect Bridge Client
    await connectBridgeClient();
    
    // Step 5: Show main UI
    mainWindow.webContents.send('show-main-interface');
    
    // Step 6: Setup IPC handlers for main application
    setupMainApplicationIPC();
    
    // Step 7: Start health monitoring
    startHealthMonitoring();
    
    console.log('Application ready');
    mainWindow.webContents.send('app-ready');
    
  } catch (error) {
    console.error('Normal startup failed:', error);
    handleStartupError(error);
  }
}

async function startBridgeServer() {
  const wslConfig = config.getWSLConfig();
  const bridgeConfig = config.getBridgeConfig();
  
  console.log('Starting Claude Bridge Server...');
  
  // Start server in WSL2
  const serverProcess = await wslManager.executeCommand(
    wslConfig.distro,
    `node ~/claude-bridge/bridge-server.js --port ${bridgeConfig.port}`,
    { 
      asUser: wslConfig.username,
      detached: true
    }
  );
  
  // Store process reference for cleanup
  app.set('bridgeServerProcess', serverProcess);
  
  // Wait for server to be ready
  await sleep(2000);
}

async function connectBridgeClient() {
  const bridgeConfig = config.getBridgeConfig();
  
  console.log('Connecting to Claude Bridge...');
  
  claudeBridge = new ClaudeBridge({
    host: bridgeConfig.host,
    port: bridgeConfig.port
  });
  
  // Setup event handlers
  claudeBridge.on('connected', () => {
    console.log('Bridge connected');
    mainWindow.webContents.send('bridge-status', { connected: true });
  });
  
  claudeBridge.on('disconnected', () => {
    console.warn('Bridge disconnected');
    mainWindow.webContents.send('bridge-status', { connected: false });
  });
  
  claudeBridge.on('error', (error) => {
    console.error('Bridge error:', error);
    mainWindow.webContents.send('bridge-error', { error: error.message });
  });
  
  // Connect
  await claudeBridge.connect();
  
  // Verify connection
  const alive = await claudeBridge.ping();
  if (!alive) {
    throw new Error('Bridge health check failed');
  }
}
```

### 4. Running State

**Purpose**: Normal application operation

```javascript
function setupMainApplicationIPC() {
  // Claude command execution
  ipcMain.handle('claude:execute', async (event, command, args) => {
    try {
      const result = await claudeBridge.sendCommand(command, args);
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Configuration access
  ipcMain.handle('config:getPreferences', () => {
    return config.getPreferences();
  });
  
  ipcMain.handle('config:setPreference', (event, key, value) => {
    config.setPreference(key, value);
    mainWindow.webContents.send('preference-updated', { key, value });
  });
}

function startHealthMonitoring() {
  // Monitor bridge health
  const healthCheckInterval = setInterval(async () => {
    if (!claudeBridge || !claudeBridge.connected) {
      return;
    }
    
    const alive = await claudeBridge.ping();
    if (!alive) {
      console.warn('Health check failed, attempting reconnection...');
      mainWindow.webContents.send('bridge-status', { connected: false });
      
      // Attempt reconnection
      try {
        await claudeBridge.connect();
        console.log('Reconnection successful');
      } catch (error) {
        console.error('Reconnection failed:', error);
      }
    }
  }, 30000); // Every 30 seconds
  
  // Store interval for cleanup
  app.set('healthCheckInterval', healthCheckInterval);
}
```

### 5. Paused State

**Purpose**: Handle minimize/background operation

```javascript
// Window event handlers
mainWindow.on('minimize', () => {
  const prefs = config.getPreferences();
  
  if (prefs.minimizeToTray) {
    // Hide window instead of minimizing
    mainWindow.hide();
    
    // Show tray icon
    showTrayIcon();
  }
});

mainWindow.on('restore', () => {
  // Resume normal operation
  mainWindow.show();
  
  // Hide tray icon if shown
  hideTrayIcon();
});

// Tray icon support
let trayIcon = null;

function showTrayIcon() {
  if (trayIcon) return;
  
  const { Tray, Menu } = require('electron');
  
  trayIcon = new Tray(path.join(__dirname, '../assets/icons/tray-icon.png'));
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Silmari-Coworker',
      click: () => {
        mainWindow.show();
        hideTrayIcon();
      }
    },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      }
    }
  ]);
  
  trayIcon.setContextMenu(contextMenu);
  trayIcon.setToolTip('Silmari-Coworker');
  
  trayIcon.on('click', () => {
    mainWindow.show();
    hideTrayIcon();
  });
}

function hideTrayIcon() {
  if (trayIcon) {
    trayIcon.destroy();
    trayIcon = null;
  }
}
```

### 6. Shutdown Flow

**Purpose**: Graceful application termination

```javascript
app.on('before-quit', async (event) => {
  // Prevent immediate quit to allow cleanup
  event.preventDefault();
  
  console.log('Starting graceful shutdown...');
  
  try {
    await performCleanup();
    
    // Now allow quit
    app.exit(0);
  } catch (error) {
    console.error('Cleanup error:', error);
    // Force quit anyway
    app.exit(1);
  }
});

async function performCleanup() {
  // Step 1: Save window state
  if (mainWindow && !mainWindow.isDestroyed()) {
    saveWindowState(mainWindow);
  }
  
  // Step 2: Disconnect bridge
  if (claudeBridge) {
    claudeBridge.disconnect();
  }
  
  // Step 3: Stop bridge server
  const serverProcess = app.get('bridgeServerProcess');
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill('SIGTERM');
    
    // Wait for graceful shutdown
    await sleep(2000);
    
    // Force kill if still running
    if (!serverProcess.killed) {
      serverProcess.kill('SIGKILL');
    }
  }
  
  // Step 4: Stop health monitoring
  const healthCheckInterval = app.get('healthCheckInterval');
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
  }
  
  // Step 5: Stop WSL2 (optional, based on preference)
  const prefs = config.getPreferences();
  if (prefs.stopWSL2OnExit) {
    const wslConfig = config.getWSLConfig();
    await wslManager.stopDistribution(wslConfig.distro);
  }
  
  console.log('Cleanup complete');
}

function saveWindowState(window) {
  if (window.isDestroyed()) return;
  
  const bounds = window.getBounds();
  config.saveWindowState({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    isMaximized: window.isMaximized()
  });
}
```

### 7. Error Handling

**Purpose**: Recover from errors or fail gracefully

```javascript
function handleStartupError(error) {
  console.error('Startup error:', error);
  
  // Show error dialog
  const { dialog } = require('electron');
  
  dialog.showErrorBox(
    'Startup Failed',
    `Silmari-Coworker failed to start:\n\n${error.message}\n\nPlease check the logs and try again.`
  );
  
  // Offer recovery options
  const result = dialog.showMessageBoxSync(mainWindow, {
    type: 'error',
    title: 'Startup Failed',
    message: 'Would you like to reset the application to defaults?',
    buttons: ['Reset and Retry', 'Quit'],
    defaultId: 1
  });
  
  if (result === 0) {
    // Reset configuration
    config.reset();
    
    // Restart application
    app.relaunch();
    app.exit(0);
  } else {
    // Quit
    app.quit();
  }
}

function handleFatalError(error) {
  console.error('Fatal error:', error);
  
  // Log error
  const errorLog = path.join(app.getPath('userData'), 'error.log');
  fs.appendFileSync(errorLog, `${new Date().toISOString()} - ${error.stack}\n`);
  
  // Show error and quit
  const { dialog } = require('electron');
  
  dialog.showErrorBox(
    'Fatal Error',
    `A fatal error occurred:\n\n${error.message}\n\nThe application will now close.`
  );
  
  app.exit(1);
}

// Global error handlers
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  handleFatalError(error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  // Don't exit for unhandled rejections, but log them
});
```

## Auto-Start Configuration

**Purpose**: Start application on system boot

```javascript
function setupAutoStart() {
  const prefs = config.getPreferences();
  
  if (prefs.autoStart) {
    app.setLoginItemSettings({
      openAtLogin: true,
      openAsHidden: false,
      args: ['--auto-started']
    });
  } else {
    app.setLoginItemSettings({
      openAtLogin: false
    });
  }
}

// Check if auto-started
const isAutoStarted = process.argv.includes('--auto-started');
if (isAutoStarted) {
  console.log('Application auto-started');
}
```

## Update Handling (Future)

```javascript
const { autoUpdater } = require('electron-updater');

function setupAutoUpdater() {
  autoUpdater.on('update-available', (info) => {
    mainWindow.webContents.send('update-available', info);
  });
  
  autoUpdater.on('update-downloaded', (info) => {
    const { dialog } = require('electron');
    
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'A new version has been downloaded. Restart to apply the update?',
      buttons: ['Restart', 'Later']
    }).then((result) => {
      if (result.response === 0) {
        autoUpdater.quitAndInstall();
      }
    });
  });
  
  // Check for updates
  autoUpdater.checkForUpdatesAndNotify();
}
```

## Lifecycle Events Timeline

```
0ms:    app.whenReady()
100ms:  Create main window
200ms:  Load configuration
300ms:  Check first run
350ms:  [First Run] Show setup wizard
        [Normal] Start WSL2 check
5000ms: [Normal] Connect bridge
5500ms: [Normal] Show main UI
5600ms: Application ready
```

# Testing Strategy Specification

## Overview

Comprehensive testing strategy covering unit tests, integration tests, end-to-end tests, and manual testing procedures to ensure quality and reliability of Silmari-Coworker.

## Testing Pyramid

```
                    ┌─────────────┐
                    │     E2E     │  (Few tests, high value)
                    └─────────────┘
                ┌─────────────────────┐
                │    Integration      │  (Some tests, medium coverage)
                └─────────────────────┘
            ┌───────────────────────────────┐
            │           Unit                │  (Many tests, fast execution)
            └───────────────────────────────┘
```

## Testing Tools

### Unit Testing

**Framework**: Jest

```json
{
  "devDependencies": {
    "jest": "^29.7.0",
    "@types/jest": "^29.5.0"
  },
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

**Configuration**: `jest.config.js`

```javascript
module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js',
    '!src/renderer/**/*.js' // Renderer has different testing approach
  ],
  testMatch: [
    '**/__tests__/**/*.js',
    '**/*.test.js'
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 75,
      lines: 80,
      statements: 80
    }
  }
};
```

### Integration Testing

**Framework**: Jest + Spectron/Playwright

```json
{
  "devDependencies": {
    "@playwright/test": "^1.40.0"
  }
}
```

### E2E Testing

**Framework**: Playwright for Electron

```javascript
// e2e/playwright.config.js
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  retries: 1,
  workers: 1,
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  }
});
```

## Unit Tests

### WSL Manager Tests

**File**: `src/main/__tests__/wsl-manager.test.js`

```javascript
const WSLManager = require('../wsl-manager');
const { execAsync } = require('../utils');

jest.mock('../utils');

describe('WSLManager', () => {
  let wslManager;
  
  beforeEach(() => {
    wslManager = new WSLManager();
    jest.clearAllMocks();
  });
  
  describe('isWSL2Enabled', () => {
    it('should return true when WSL2 is enabled', async () => {
      execAsync.mockResolvedValue({
        stdout: 'WSL 2\nKernel version: 5.10.16.3'
      });
      
      const result = await wslManager.isWSL2Enabled();
      expect(result).toBe(true);
    });
    
    it('should return false when WSL2 is not enabled', async () => {
      execAsync.mockRejectedValue(new Error('Command not found'));
      
      const result = await wslManager.isWSL2Enabled();
      expect(result).toBe(false);
    });
  });
  
  describe('validateUsername', () => {
    it('should accept valid usernames', () => {
      const validUsernames = ['user', 'user123', 'user-name', 'user_name'];
      
      validUsernames.forEach(username => {
        expect(() => wslManager.validateUsername(username)).not.toThrow();
      });
    });
    
    it('should reject invalid usernames', () => {
      const invalidUsernames = [
        'us', // too short
        'USER', // uppercase
        '123user', // starts with number
        'user@name', // invalid character
        'root' // reserved
      ];
      
      invalidUsernames.forEach(username => {
        expect(() => wslManager.validateUsername(username)).toThrow();
      });
    });
  });
  
  describe('createWSLUser', () => {
    it('should create user successfully', async () => {
      execAsync.mockResolvedValue({ stdout: 'User created' });
      
      await expect(
        wslManager.createWSLUser('Ubuntu', 'testuser', 'password123')
      ).resolves.not.toThrow();
      
      expect(execAsync).toHaveBeenCalledWith(
        expect.stringContaining('useradd')
      );
    });
    
    it('should throw error for existing user', async () => {
      execAsync.mockRejectedValue(new Error('User already exists'));
      
      await expect(
        wslManager.createWSLUser('Ubuntu', 'testuser', 'password123')
      ).rejects.toThrow();
    });
  });
});
```

### Configuration Store Tests

**File**: `src/main/__tests__/config-store.test.js`

```javascript
const ConfigStore = require('../config-store');
const fs = require('fs');
const path = require('path');

describe('ConfigStore', () => {
  let config;
  let tempDir;
  
  beforeEach(() => {
    // Use temporary directory for testing
    tempDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'config-test-'));
    process.env.APPDATA = tempDir;
    
    config = new ConfigStore();
  });
  
  afterEach(() => {
    // Clean up
    fs.rmSync(tempDir, { recursive: true });
  });
  
  it('should initialize with default values', () => {
    expect(config.isFirstRun()).toBe(true);
    expect(config.get('bridgePort')).toBe(8765);
  });
  
  it('should persist configuration', () => {
    config.set('wslUsername', 'testuser');
    
    // Create new instance
    const config2 = new ConfigStore();
    expect(config2.get('wslUsername')).toBe('testuser');
  });
  
  it('should validate against schema', () => {
    expect(() => {
      config.set('bridgePort', 999999); // Exceeds maximum
    }).toThrow();
  });
  
  it('should mark setup as complete', () => {
    config.markSetupComplete();
    
    expect(config.isFirstRun()).toBe(false);
    expect(config.get('setupCompleted')).toBe(true);
    expect(config.get('setupCompletedAt')).toBeDefined();
  });
});
```

### Claude Bridge Tests

**File**: `src/main/__tests__/claude-bridge.test.js`

```javascript
const ClaudeBridge = require('../claude-bridge');
const WebSocket = require('ws');

jest.mock('ws');

describe('ClaudeBridge', () => {
  let bridge;
  let mockWs;
  
  beforeEach(() => {
    mockWs = {
      on: jest.fn(),
      send: jest.fn(),
      close: jest.fn(),
      readyState: WebSocket.OPEN
    };
    
    WebSocket.mockImplementation(() => mockWs);
    
    bridge = new ClaudeBridge();
  });
  
  describe('connect', () => {
    it('should connect successfully', async () => {
      const connectPromise = bridge.connect();
      
      // Simulate open event
      const openHandler = mockWs.on.mock.calls.find(call => call[0] === 'open')[1];
      openHandler();
      
      await expect(connectPromise).resolves.toBeUndefined();
      expect(bridge.connected).toBe(true);
    });
    
    it('should handle connection errors', async () => {
      const connectPromise = bridge.connect();
      
      // Simulate error event
      const errorHandler = mockWs.on.mock.calls.find(call => call[0] === 'error')[1];
      errorHandler(new Error('Connection refused'));
      
      await expect(connectPromise).rejects.toThrow('Connection refused');
    });
  });
  
  describe('sendCommand', () => {
    beforeEach(async () => {
      // Setup connected state
      const connectPromise = bridge.connect();
      const openHandler = mockWs.on.mock.calls.find(call => call[0] === 'open')[1];
      openHandler();
      await connectPromise;
    });
    
    it('should send command and receive response', async () => {
      const commandPromise = bridge.sendCommand('test', { arg: 'value' });
      
      // Get message handler
      const messageHandler = mockWs.on.mock.calls.find(call => call[0] === 'message')[1];
      
      // Simulate response
      messageHandler(JSON.stringify({
        type: 'response',
        payload: {
          id: 0,
          status: 'success',
          result: { data: 'test result' }
        }
      }));
      
      const result = await commandPromise;
      expect(result).toEqual({ data: 'test result' });
    });
    
    it('should timeout on no response', async () => {
      const commandPromise = bridge.sendCommand('test', {});
      
      // Don't send response, let it timeout
      await expect(commandPromise).rejects.toThrow('Command timeout');
    }, 35000); // Longer than timeout
  });
});
```

## Integration Tests

### First-Run Flow Integration Test

**File**: `tests/integration/first-run.test.js`

```javascript
const { app, BrowserWindow } = require('electron');
const WSLManager = require('../../src/main/wsl-manager');
const ConfigStore = require('../../src/main/config-store');

describe('First-Run Flow Integration', () => {
  let mainWindow;
  let config;
  let wslManager;
  
  beforeAll(async () => {
    // Initialize app
    await app.whenReady();
    
    // Use test configuration
    config = new ConfigStore();
    config.set('isFirstRun', true);
    
    wslManager = new WSLManager();
  });
  
  afterAll(async () => {
    await app.quit();
  });
  
  it('should complete first-run setup flow', async () => {
    // Step 1: Check if WSL2 is installed
    const isWSL2Installed = await wslManager.isWSL2Enabled();
    
    if (!isWSL2Installed) {
      // Would install WSL2 in real scenario
      console.log('WSL2 not installed, skipping full test');
      return;
    }
    
    // Step 2: Create test user
    const username = `test-${Date.now()}`;
    const password = 'TestPassword123!';
    
    await wslManager.createWSLUser('Ubuntu', username, password);
    
    // Step 3: Verify user creation
    const userExists = await wslManager.checkUserExists('Ubuntu', username);
    expect(userExists).toBe(true);
    
    // Step 4: Update configuration
    config.setWSLConfig({
      username,
      credentialsSet: true
    });
    
    config.markSetupComplete();
    
    // Step 5: Verify configuration
    expect(config.isFirstRun()).toBe(false);
    expect(config.get('wslUsername')).toBe(username);
    
    // Cleanup: Delete test user
    await wslManager.deleteUser('Ubuntu', username);
  }, 60000); // 60 second timeout
});
```

### Communication Bridge Integration Test

**File**: `tests/integration/bridge.test.js`

```javascript
const ClaudeBridge = require('../../src/main/claude-bridge');
const ClaudeBridgeServer = require('../../src/bridge-server');

describe('Communication Bridge Integration', () => {
  let server;
  let client;
  
  beforeAll(async () => {
    // Start server
    server = new ClaudeBridgeServer({ port: 8766 });
    server.start();
    
    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
  });
  
  afterAll(() => {
    if (client) client.disconnect();
    if (server) server.stop();
  });
  
  it('should establish connection', async () => {
    client = new ClaudeBridge({ port: 8766 });
    await client.connect();
    
    expect(client.connected).toBe(true);
  });
  
  it('should send and receive messages', async () => {
    client = new ClaudeBridge({ port: 8766 });
    await client.connect();
    
    const result = await client.sendCommand('echo', { message: 'test' });
    expect(result).toBeDefined();
  });
  
  it('should handle disconnection and reconnection', async () => {
    client = new ClaudeBridge({ port: 8766 });
    await client.connect();
    
    // Disconnect
    client.disconnect();
    expect(client.connected).toBe(false);
    
    // Reconnect
    await client.connect();
    expect(client.connected).toBe(true);
  });
});
```

## End-to-End Tests

### Installation and Setup E2E Test

**File**: `e2e/setup.spec.js`

```javascript
const { test, expect } = require('@playwright/test');
const { _electron: electron } = require('playwright');

test.describe('Setup Flow', () => {
  let electronApp;
  let firstWindow;
  
  test.beforeAll(async () => {
    // Launch Electron app
    electronApp = await electron.launch({
      args: ['src/main/index.js']
    });
    
    // Get first window
    firstWindow = await electronApp.firstWindow();
  });
  
  test.afterAll(async () => {
    await electronApp.close();
  });
  
  test('should show setup wizard on first run', async () => {
    // Wait for setup wizard to appear
    await firstWindow.waitForSelector('[data-testid="setup-wizard"]');
    
    // Check for welcome screen
    const welcomeText = await firstWindow.textContent('[data-testid="welcome-message"]');
    expect(welcomeText).toContain('Welcome to Silmari-Coworker');
  });
  
  test('should validate username input', async () => {
    // Navigate to user creation screen
    await firstWindow.click('[data-testid="get-started-button"]');
    await firstWindow.waitForSelector('[data-testid="user-creation-form"]');
    
    // Try invalid username
    await firstWindow.fill('[data-testid="username-input"]', 'A'); // Too short
    await firstWindow.click('[data-testid="create-account-button"]');
    
    // Should show error
    const error = await firstWindow.textContent('[data-testid="username-error"]');
    expect(error).toContain('at least 3 characters');
  });
  
  test('should validate password input', async () => {
    // Fill valid username
    await firstWindow.fill('[data-testid="username-input"]', 'testuser');
    
    // Try weak password
    await firstWindow.fill('[data-testid="password-input"]', '123'); // Too short
    await firstWindow.click('[data-testid="create-account-button"]');
    
    // Should show error
    const error = await firstWindow.textContent('[data-testid="password-error"]');
    expect(error).toContain('at least 8 characters');
  });
});
```

### Main Application E2E Test

**File**: `e2e/main-app.spec.js`

```javascript
const { test, expect } = require('@playwright/test');
const { _electron: electron } = require('playwright');

test.describe('Main Application', () => {
  let electronApp;
  let firstWindow;
  
  test.beforeAll(async () => {
    // Setup completed configuration
    // (In real test, would use test fixtures)
    
    electronApp = await electron.launch({
      args: ['src/main/index.js']
    });
    
    firstWindow = await electronApp.firstWindow();
  });
  
  test.afterAll(async () => {
    await electronApp.close();
  });
  
  test('should show main interface after setup', async () => {
    await firstWindow.waitForSelector('[data-testid="main-interface"]');
    
    // Check for main components
    await expect(firstWindow.locator('[data-testid="claude-interface"]')).toBeVisible();
    await expect(firstWindow.locator('[data-testid="connection-status"]')).toBeVisible();
  });
  
  test('should show connection status', async () => {
    const status = await firstWindow.textContent('[data-testid="connection-status"]');
    expect(status).toMatch(/Connected|Disconnected|Connecting/);
  });
  
  test('should allow sending messages', async () => {
    // Type message
    await firstWindow.fill('[data-testid="message-input"]', 'Hello Claude');
    
    // Send message
    await firstWindow.click('[data-testid="send-button"]');
    
    // Check message appears
    await expect(
      firstWindow.locator('[data-testid="message"]', { hasText: 'Hello Claude' })
    ).toBeVisible();
  });
});
```

## Manual Testing

### Test Cases

#### TC-001: First-Time Installation
**Objective**: Verify clean installation on system without WSL2

**Prerequisites**: Windows 10/11 without WSL2 installed

**Steps**:
1. Run installer
2. Accept admin elevation
3. Complete installation
4. Launch application
5. Complete setup wizard
6. Create WSL2 user
7. Wait for environment setup
8. Verify main interface appears

**Expected Result**: Application installs and completes setup successfully

#### TC-002: WSL2 User Creation
**Objective**: Verify user creation process

**Steps**:
1. Enter username "testuser123"
2. Enter password "TestPassword123!"
3. Confirm password
4. Click "Create Account"
5. Wait for completion

**Expected Result**: User created successfully, no errors

#### TC-003: Bridge Communication
**Objective**: Verify communication between Electron and WSL2

**Steps**:
1. Launch application
2. Wait for connection
3. Verify connection status shows "Connected"
4. Send test command
5. Verify response received

**Expected Result**: Commands execute and responses display correctly

### Exploratory Testing

**Areas to explore**:
- Window resizing and state persistence
- Theme changes
- Settings modifications
- Error handling and recovery
- Long-running operations
- Resource usage under load

### Performance Testing

**Metrics to measure**:
- Application startup time
- WSL2 startup time
- Bridge connection time
- Message latency
- Memory usage
- CPU usage

**Tools**:
- Windows Performance Monitor
- Electron DevTools Performance tab
- Task Manager

## Test Coverage

### Coverage Goals

| Component | Target Coverage |
|-----------|----------------|
| WSL Manager | 90% |
| Configuration Store | 85% |
| Claude Bridge | 85% |
| UI Components | 70% |
| Overall | 80% |

### Coverage Report

```bash
# Generate coverage report
npm run test:coverage

# View HTML report
start coverage/lcov-report/index.html
```

## Continuous Testing

### Pre-commit Hooks

**File**: `.husky/pre-commit`

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run linter
npm run lint

# Run tests
npm test
```

### CI Testing

Run all tests on every pull request and push to main branch (see GitHub Actions workflow in build-deployment.md).

## Test Data

### Test Fixtures

**File**: `tests/fixtures/config-fixture.json`

```json
{
  "isFirstRun": false,
  "setupCompleted": true,
  "wslDistro": "Ubuntu",
  "wslUsername": "testuser",
  "credentialsSet": true,
  "bridgePort": 8765
}
```

### Mock Data

```javascript
// tests/mocks/wsl-output.js
module.exports = {
  wslStatus: `
WSL version: 2.0.0.0
Kernel version: 5.10.16.3
WSLg version: 1.0.51
`,
  
  distroList: `
  NAME            STATE           VERSION
* Ubuntu          Running         2
  Ubuntu-20.04    Stopped         2
`
};
```

## Debugging Tests

### Debug Configuration

**File**: `.vscode/launch.json`

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Jest Tests",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand", "--no-cache"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### Debugging Tips

- Use `test.only()` to run single test
- Add `console.log()` for inspection
- Use Jest's `--verbose` flag
- Check test timeouts for async operations
- Use screenshots in E2E tests for visual debugging

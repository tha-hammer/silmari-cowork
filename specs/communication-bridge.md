# Communication Bridge Specification

## Overview

The Communication Bridge enables bidirectional communication between the Electron main process (Windows) and Claude Dev (WSL2 Ubuntu), facilitating real-time command execution and response handling.

## Architecture

### Communication Layers

```
┌──────────────────────────────────────┐
│       Renderer Process (UI)          │
└──────────────────────────────────────┘
                  ▲
                  │ Electron IPC
                  ▼
┌──────────────────────────────────────┐
│    Main Process (Windows)            │
│  ┌────────────────────────────────┐  │
│  │    Claude Bridge Client        │  │
│  │    - WebSocket Client          │  │
│  │    - Message Queue             │  │
│  │    - Connection Manager        │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
                  ▲
                  │ WebSocket
                  │ ws://127.0.0.1:8765
                  ▼
┌──────────────────────────────────────┐
│    WSL2 Ubuntu                       │
│  ┌────────────────────────────────┐  │
│  │    Claude Bridge Server        │  │
│  │    - WebSocket Server          │  │
│  │    - Command Handler           │  │
│  │    - Claude Dev Interface      │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

## WebSocket Protocol

### Server (WSL2 Side)

#### Server Implementation

```javascript
// bridge-server.js (runs in WSL2)
const WebSocket = require('ws');
const ClaudeDevInterface = require('./claude-dev-interface');

class ClaudeBridgeServer {
  constructor(options = {}) {
    this.port = options.port || 8765;
    this.host = '127.0.0.1'; // Localhost only for security
    this.claudeDev = new ClaudeDevInterface();
    this.clients = new Set();
  }
  
  start() {
    this.wss = new WebSocket.Server({
      host: this.host,
      port: this.port
    });
    
    this.wss.on('connection', (ws, request) => {
      console.log('Client connected');
      this.handleConnection(ws, request);
    });
    
    this.wss.on('error', (error) => {
      console.error('WebSocket server error:', error);
    });
    
    console.log(`Claude Bridge Server listening on ${this.host}:${this.port}`);
  }
  
  handleConnection(ws, request) {
    // Add to client set
    this.clients.add(ws);
    
    // Set up message handler
    ws.on('message', async (data) => {
      await this.handleMessage(ws, data);
    });
    
    // Handle disconnection
    ws.on('close', () => {
      console.log('Client disconnected');
      this.clients.delete(ws);
    });
    
    // Handle errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      this.clients.delete(ws);
    });
    
    // Send ready message
    this.sendMessage(ws, {
      type: 'ready',
      payload: { status: 'connected' }
    });
  }
  
  async handleMessage(ws, data) {
    try {
      const message = JSON.parse(data);
      console.log('Received message:', message.type);
      
      switch (message.type) {
        case 'command':
          await this.handleCommand(ws, message);
          break;
          
        case 'ping':
          this.sendMessage(ws, { type: 'pong', payload: {} });
          break;
          
        default:
          this.sendError(ws, `Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error('Message handling error:', error);
      this.sendError(ws, error.message);
    }
  }
  
  async handleCommand(ws, message) {
    const { id, command, args } = message.payload;
    
    try {
      // Execute command via Claude Dev interface
      const result = await this.claudeDev.execute(command, args);
      
      // Send response
      this.sendMessage(ws, {
        type: 'response',
        payload: { id, result, status: 'success' }
      });
      
    } catch (error) {
      this.sendMessage(ws, {
        type: 'response',
        payload: { id, error: error.message, status: 'error' }
      });
    }
  }
  
  sendMessage(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }
  
  sendError(ws, error) {
    this.sendMessage(ws, {
      type: 'error',
      payload: { error }
    });
  }
  
  broadcast(message) {
    for (const client of this.clients) {
      this.sendMessage(client, message);
    }
  }
  
  stop() {
    this.wss.close();
    console.log('Claude Bridge Server stopped');
  }
}

// Start server
if (require.main === module) {
  const server = new ClaudeBridgeServer();
  server.start();
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    server.stop();
    process.exit(0);
  });
}

module.exports = ClaudeBridgeServer;
```

### Client (Electron Main Process)

#### Client Implementation

```javascript
// claude-bridge.js (Electron main process)
const WebSocket = require('ws');
const EventEmitter = require('events');

class ClaudeBridge extends EventEmitter {
  constructor(options = {}) {
    super();
    this.host = options.host || '127.0.0.1';
    this.port = options.port || 8765;
    this.ws = null;
    this.connected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 2000;
    this.messageQueue = [];
    this.pendingResponses = new Map();
    this.messageId = 0;
  }
  
  connect() {
    return new Promise((resolve, reject) => {
      const url = `ws://${this.host}:${this.port}`;
      console.log(`Connecting to Claude Bridge at ${url}`);
      
      this.ws = new WebSocket(url);
      
      this.ws.on('open', () => {
        console.log('Connected to Claude Bridge');
        this.connected = true;
        this.reconnectAttempts = 0;
        this.emit('connected');
        
        // Process queued messages
        this.processMessageQueue();
        
        resolve();
      });
      
      this.ws.on('message', (data) => {
        this.handleMessage(data);
      });
      
      this.ws.on('close', () => {
        console.log('Disconnected from Claude Bridge');
        this.connected = false;
        this.emit('disconnected');
        
        // Attempt reconnection
        this.attemptReconnect();
      });
      
      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
        
        if (!this.connected) {
          reject(error);
        }
      });
    });
  }
  
  handleMessage(data) {
    try {
      const message = JSON.parse(data);
      console.log('Received message:', message.type);
      
      switch (message.type) {
        case 'ready':
          this.emit('ready');
          break;
          
        case 'response':
          this.handleResponse(message.payload);
          break;
          
        case 'event':
          this.emit('claude-event', message.payload);
          break;
          
        case 'pong':
          this.emit('pong');
          break;
          
        case 'error':
          this.emit('server-error', message.payload);
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  }
  
  handleResponse(payload) {
    const { id, result, error, status } = payload;
    
    const pending = this.pendingResponses.get(id);
    if (pending) {
      this.pendingResponses.delete(id);
      
      if (status === 'success') {
        pending.resolve(result);
      } else {
        pending.reject(new Error(error));
      }
    }
  }
  
  sendCommand(command, args = {}) {
    return new Promise((resolve, reject) => {
      const id = this.messageId++;
      
      const message = {
        type: 'command',
        payload: { id, command, args }
      };
      
      // Store pending response handler
      this.pendingResponses.set(id, { resolve, reject });
      
      // Set timeout
      const timeout = setTimeout(() => {
        this.pendingResponses.delete(id);
        reject(new Error('Command timeout'));
      }, 30000); // 30 second timeout
      
      // Override resolve/reject to clear timeout
      const originalResolve = resolve;
      const originalReject = reject;
      
      this.pendingResponses.set(id, {
        resolve: (result) => {
          clearTimeout(timeout);
          originalResolve(result);
        },
        reject: (error) => {
          clearTimeout(timeout);
          originalReject(error);
        }
      });
      
      // Send message
      this.sendMessage(message);
    });
  }
  
  sendMessage(message) {
    if (this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Queue message for later
      this.messageQueue.push(message);
    }
  }
  
  processMessageQueue() {
    while (this.messageQueue.length > 0 && this.connected) {
      const message = this.messageQueue.shift();
      this.ws.send(JSON.stringify(message));
    }
  }
  
  ping() {
    return new Promise((resolve) => {
      this.once('pong', resolve);
      this.sendMessage({ type: 'ping', payload: {} });
      
      // Timeout
      setTimeout(() => resolve(false), 5000);
    });
  }
  
  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('reconnect-failed');
      return;
    }
    
    this.reconnectAttempts++;
    console.log(`Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
    
    setTimeout(() => {
      this.connect().catch((error) => {
        console.error('Reconnection failed:', error);
      });
    }, this.reconnectDelay * this.reconnectAttempts);
  }
  
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }
}

module.exports = ClaudeBridge;
```

## Message Protocol

### Message Format

All messages follow this JSON structure:

```json
{
  "type": "message_type",
  "payload": {
    // Message-specific data
  }
}
```

### Message Types

#### Client → Server

**1. Command**
```json
{
  "type": "command",
  "payload": {
    "id": 123,
    "command": "execute_task",
    "args": {
      "task": "analyze_code",
      "file": "/path/to/file.js"
    }
  }
}
```

**2. Ping**
```json
{
  "type": "ping",
  "payload": {}
}
```

#### Server → Client

**1. Ready**
```json
{
  "type": "ready",
  "payload": {
    "status": "connected"
  }
}
```

**2. Response**
```json
{
  "type": "response",
  "payload": {
    "id": 123,
    "status": "success",
    "result": {
      // Command result data
    }
  }
}
```

**3. Event**
```json
{
  "type": "event",
  "payload": {
    "event": "progress_update",
    "data": {
      "progress": 50,
      "message": "Processing..."
    }
  }
}
```

**4. Error**
```json
{
  "type": "error",
  "payload": {
    "error": "Error message"
  }
}
```

**5. Pong**
```json
{
  "type": "pong",
  "payload": {}
}
```

## Electron IPC Integration

### Main Process IPC Handlers

```javascript
// main/index.js
const { ipcMain } = require('electron');
const ClaudeBridge = require('./claude-bridge');

function setupIPC(claudeBridge) {
  // Execute command
  ipcMain.handle('claude:execute', async (event, command, args) => {
    try {
      const result = await claudeBridge.sendCommand(command, args);
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Get connection status
  ipcMain.handle('claude:status', async () => {
    return { connected: claudeBridge.connected };
  });
  
  // Ping server
  ipcMain.handle('claude:ping', async () => {
    const alive = await claudeBridge.ping();
    return { alive };
  });
  
  // Forward events to renderer
  claudeBridge.on('claude-event', (event) => {
    mainWindow.webContents.send('claude-event', event);
  });
  
  claudeBridge.on('connected', () => {
    mainWindow.webContents.send('claude-status', { connected: true });
  });
  
  claudeBridge.on('disconnected', () => {
    mainWindow.webContents.send('claude-status', { connected: false });
  });
}
```

### Preload Script

```javascript
// preload/preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('claudeAPI', {
  execute: (command, args) => ipcRenderer.invoke('claude:execute', command, args),
  getStatus: () => ipcRenderer.invoke('claude:status'),
  ping: () => ipcRenderer.invoke('claude:ping'),
  
  // Event listeners
  onEvent: (callback) => {
    ipcRenderer.on('claude-event', (event, data) => callback(data));
  },
  onStatusChange: (callback) => {
    ipcRenderer.on('claude-status', (event, status) => callback(status));
  }
});
```

### Renderer Process Usage

```javascript
// renderer/app.js
async function executeCommand() {
  const result = await window.claudeAPI.execute('analyze_code', {
    file: '/path/to/file.js'
  });
  
  if (result.success) {
    console.log('Result:', result.result);
  } else {
    console.error('Error:', result.error);
  }
}

// Listen for events
window.claudeAPI.onEvent((event) => {
  console.log('Claude event:', event);
});

// Monitor connection status
window.claudeAPI.onStatusChange((status) => {
  console.log('Connection status:', status.connected);
});
```

## Connection Management

### Startup Sequence

```javascript
async function startClaudeBridge(wslManager, distroName, username) {
  // 1. Start bridge server in WSL2
  const serverProcess = await wslManager.executeCommand(
    distroName,
    'node ~/claude-bridge/bridge-server.js',
    { asUser: username, detached: true }
  );
  
  // 2. Wait for server to be ready
  await sleep(2000);
  
  // 3. Connect client
  const claudeBridge = new ClaudeBridge();
  await claudeBridge.connect();
  
  // 4. Verify connection
  const alive = await claudeBridge.ping();
  if (!alive) {
    throw new Error('Bridge health check failed');
  }
  
  return claudeBridge;
}
```

### Health Monitoring

```javascript
class BridgeHealthMonitor {
  constructor(claudeBridge) {
    this.bridge = claudeBridge;
    this.healthCheckInterval = null;
  }
  
  start() {
    this.healthCheckInterval = setInterval(async () => {
      const alive = await this.bridge.ping();
      
      if (!alive) {
        console.warn('Bridge health check failed');
        this.bridge.emit('health-check-failed');
      }
    }, 30000); // Check every 30 seconds
  }
  
  stop() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}
```

### Graceful Shutdown

```javascript
async function shutdownClaudeBridge(claudeBridge, serverProcess) {
  // 1. Disconnect client
  claudeBridge.disconnect();
  
  // 2. Stop server process
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill('SIGTERM');
    
    // Wait for graceful shutdown
    await sleep(2000);
    
    // Force kill if still running
    if (!serverProcess.killed) {
      serverProcess.kill('SIGKILL');
    }
  }
}
```

## Error Handling

### Connection Errors

```javascript
claudeBridge.on('error', (error) => {
  if (error.code === 'ECONNREFUSED') {
    // Server not running
    console.error('Bridge server not running');
    // Attempt to restart server
  } else if (error.code === 'ETIMEDOUT') {
    // Connection timeout
    console.error('Connection timeout');
    // Attempt reconnection
  } else {
    console.error('Connection error:', error);
  }
});
```

### Message Timeouts

```javascript
const TIMEOUT_DURATION = 30000; // 30 seconds

function sendCommandWithTimeout(command, args) {
  return Promise.race([
    claudeBridge.sendCommand(command, args),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Command timeout')), TIMEOUT_DURATION)
    )
  ]);
}
```

### Retry Logic

```javascript
async function executeWithRetry(command, args, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await claudeBridge.sendCommand(command, args);
    } catch (error) {
      console.warn(`Attempt ${i + 1} failed:`, error.message);
      
      if (i === maxRetries - 1) {
        throw error;
      }
      
      // Exponential backoff
      await sleep(1000 * Math.pow(2, i));
    }
  }
}
```

## Performance Considerations

### Message Batching

```javascript
class MessageBatcher {
  constructor(bridge, batchInterval = 100) {
    this.bridge = bridge;
    this.batchInterval = batchInterval;
    this.batch = [];
    this.timer = null;
  }
  
  add(message) {
    this.batch.push(message);
    
    if (!this.timer) {
      this.timer = setTimeout(() => {
        this.flush();
      }, this.batchInterval);
    }
  }
  
  flush() {
    if (this.batch.length > 0) {
      this.bridge.sendMessage({
        type: 'batch',
        payload: { messages: this.batch }
      });
      
      this.batch = [];
    }
    
    this.timer = null;
  }
}
```

### Binary Data Support

```javascript
// For large file transfers
ws.on('message', (data, isBinary) => {
  if (isBinary) {
    // Handle binary data
    handleBinaryData(data);
  } else {
    // Handle text/JSON data
    handleTextData(data);
  }
});
```

## Testing

### Mock Bridge for Testing

```javascript
class MockClaudeBridge extends EventEmitter {
  constructor() {
    super();
    this.connected = true;
  }
  
  async connect() {
    return Promise.resolve();
  }
  
  async sendCommand(command, args) {
    // Mock response
    return { success: true, data: 'mock result' };
  }
  
  async ping() {
    return true;
  }
  
  disconnect() {
    this.connected = false;
  }
}
```

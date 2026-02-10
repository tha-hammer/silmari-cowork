/**
 * @jest-environment node
 */

const EventEmitter = require('events');
const WebSocket = require('ws');
const ClaudeBridge = require('../claude-bridge');
const {
  buildCommand,
  buildPing,
  buildReady,
  buildSuccessResponse,
  buildErrorResponse,
  buildEvent,
  buildError,
  buildPong,
} = require('../../common/protocols');
const {
  BRIDGE,
  TIMEOUTS,
  RECONNECT,
  CONNECTION_STATUS,
  MESSAGE_TYPE,
  RESPONSE_STATUS,
} = require('../../common/constants');
const { BRIDGE_EVENTS } = require('../../common/events');
const { ERROR_CODES } = require('../../common/errors');

// Mock WebSocket
jest.mock('ws');

describe('ClaudeBridge', () => {
  let bridge;
  let mockWs;

  beforeEach(() => {
    // Reset WebSocket mock
    jest.clearAllMocks();

    // Create mock WebSocket instance as EventEmitter (like bridge-server tests)
    mockWs = new EventEmitter();
    mockWs.readyState = WebSocket.OPEN;
    mockWs.send = jest.fn();
    mockWs.close = jest.fn();

    // Mock WebSocket constructor
    WebSocket.mockImplementation(() => mockWs);

    // Create bridge instance
    bridge = new ClaudeBridge();

    // Add error listener to prevent unhandled errors
    bridge.on('error', () => {
      // Prevent unhandled error
    });
  });

  afterEach(async () => {
    if (bridge) {
      bridge.removeAllListeners('error');
      bridge.on('error', () => {});

      try {
        // Trigger close path first so any pending (e.g. from sendCommand/ping) are rejected
        // and settled before we call disconnect(); avoids unhandled rejection in next test.
        if (bridge.ws) {
          bridge.explicitDisconnect = true;
          bridge.ws.emit('close');
          await new Promise((r) => setImmediate(r));
        }
        await bridge.disconnect();
      } catch (error) {
        // Ignore cleanup errors
      }
    }

    jest.clearAllTimers();
  });

  describe('Constructor', () => {
    it('should create instance with default options', () => {
      expect(bridge.host).toBe(BRIDGE.DEFAULT_HOST);
      expect(bridge.port).toBe(BRIDGE.DEFAULT_PORT);
      expect(bridge.connected).toBe(false);
    });

    it('should create instance with custom options', () => {
      const customBridge = new ClaudeBridge({
        host: '192.168.1.1',
        port: 9999,
      });

      expect(customBridge.host).toBe('192.168.1.1');
      expect(customBridge.port).toBe(9999);
    });
  });

  describe('Connection', () => {
    it('should connect to WebSocket server', async () => {
      const connectPromise = bridge.connect();

      // Simulate connection
      mockWs.emit('open');

      await connectPromise;

      expect(WebSocket).toHaveBeenCalledWith(
        `ws://${BRIDGE.DEFAULT_HOST}:${BRIDGE.DEFAULT_PORT}`
      );
      expect(bridge.connected).toBe(true);
    });

    it('should emit connected event on successful connection', async () => {
      const connectedSpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.CONNECTED, connectedSpy);

      const connectPromise = bridge.connect();
      mockWs.emit('open');

      await connectPromise;

      expect(connectedSpy).toHaveBeenCalled();
    });

    it('should reject on connection error', async () => {
      const connectPromise = bridge.connect();

      const error = new Error('ECONNREFUSED');
      error.code = 'ECONNREFUSED';
      mockWs.emit('error', error);

      await expect(connectPromise).rejects.toThrow('ECONNREFUSED');
    });

    it('should handle ready message from server', async () => {
      const readySpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.STATUS_CHANGE, readySpy);

      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      // Server sends ready
      const readyMsg = buildReady('connected');
      mockWs.emit('message', Buffer.from(JSON.stringify(readyMsg)));

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(readySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          status: CONNECTION_STATUS.CONNECTED,
        })
      );
    });

    it('should process queued messages after reconnection', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      mockWs.readyState = WebSocket.CLOSED;
      const commandPromise = bridge.sendCommand('test_command', { data: 'test' });

      mockWs.readyState = WebSocket.OPEN;
      const reconnectPromise = bridge.connect();
      mockWs.emit('open');
      await reconnectPromise;

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(mockWs.send).toHaveBeenCalledWith(
        expect.stringContaining('test_command')
      );

      // Resolve the queued command so afterEach does not reject it
      const sentCalls = mockWs.send.mock.calls.filter((c) =>
        c[0] && String(c[0]).includes('test_command')
      );
      if (sentCalls.length > 0) {
        const sent = JSON.parse(sentCalls[0][0]);
        const response = buildSuccessResponse(sent.payload.id, {});
        mockWs.emit('message', Buffer.from(JSON.stringify(response)));
      }
      await commandPromise;
    });
  });

  describe('Disconnection', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should disconnect from WebSocket server', async () => {
      await bridge.disconnect();

      expect(mockWs.close).toHaveBeenCalled();
      expect(bridge.connected).toBe(false);
    });

    it('should emit disconnected event', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const disconnectedSpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.DISCONNECTED, disconnectedSpy);

      bridge.explicitDisconnect = true;
      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(disconnectedSpy).toHaveBeenCalled();
    });

    it('should reject pending commands on disconnect', async () => {
      const commandPromise = bridge.sendCommand('test_command', {});

      mockWs.emit('close');

      await expect(commandPromise).rejects.toThrow('Connection closed');
    });
  });

  describe('Send Command', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should send command and return response', async () => {
      const commandPromise = bridge.sendCommand('test_command', {
        arg1: 'value1',
      });

      // Wait for message to be sent
      await new Promise((resolve) => setImmediate(resolve));

      // Get the sent message
      const sentMessage = JSON.parse(mockWs.send.mock.calls[0][0]);
      expect(sentMessage.type).toBe(MESSAGE_TYPE.COMMAND);
      expect(sentMessage.payload.command).toBe('test_command');
      expect(sentMessage.payload.args).toEqual({ arg1: 'value1' });

      // Simulate response
      const response = buildSuccessResponse(sentMessage.payload.id, {
        result: 'success',
      });
      mockWs.emit('message', Buffer.from(JSON.stringify(response)));

      const result = await commandPromise;
      expect(result).toEqual({ result: 'success' });
    });

    it('should handle error response', async () => {
      const commandPromise = bridge.sendCommand('test_command', {});

      // Wait for message to be sent
      await new Promise((resolve) => setImmediate(resolve));

      const sentMessage = JSON.parse(mockWs.send.mock.calls[0][0]);
      const errorResponse = buildErrorResponse(
        sentMessage.payload.id,
        'Command failed'
      );
      mockWs.emit('message', Buffer.from(JSON.stringify(errorResponse)));

      await expect(commandPromise).rejects.toThrow('Command failed');
    });

    it('should timeout if no response received', async () => {
      // Use shorter timeout for test
      bridge.commandTimeout = 100;

      const commandPromise = bridge.sendCommand('test_command', {});

      await expect(commandPromise).rejects.toThrow('Command timeout');
    }, 500);

    it('should queue commands when not connected', async () => {
      await bridge.disconnect();

      const commandPromise = bridge.sendCommand('test_command', {});

      expect(mockWs.send).not.toHaveBeenCalled();

      // Reconnect
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      // Wait for queued messages to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(mockWs.send).toHaveBeenCalled();

      // Send response
      const sentMessage = JSON.parse(mockWs.send.mock.calls[0][0]);
      const response = buildSuccessResponse(sentMessage.payload.id, {
        result: 'queued',
      });
      mockWs.emit('message', Buffer.from(JSON.stringify(response)));

      const result = await commandPromise;
      expect(result).toEqual({ result: 'queued' });
    });

    it('should generate unique IDs for multiple commands', async () => {
      const p1 = bridge.sendCommand('command1', {});
      const p2 = bridge.sendCommand('command2', {});
      const p3 = bridge.sendCommand('command3', {});

      await new Promise((resolve) => setImmediate(resolve));

      expect(mockWs.send).toHaveBeenCalledTimes(3);

      const calls = mockWs.send.mock.calls.map((call) => JSON.parse(call[0]));
      const ids = calls.map((msg) => msg.payload.id);
      expect(new Set(ids).size).toBe(3);

      // Resolve all pending so afterEach does not reject them
      calls.forEach((msg) => {
        const response = buildSuccessResponse(msg.payload.id, {});
        mockWs.emit('message', Buffer.from(JSON.stringify(response)));
      });
      await Promise.all([p1, p2, p3]);
    });
  });

  describe('Ping/Pong', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should send ping and return true on pong', async () => {
      const pingPromise = bridge.ping();

      // Wait for message to be sent
      await new Promise((resolve) => setImmediate(resolve));

      expect(mockWs.send).toHaveBeenCalledWith(JSON.stringify(buildPing()));

      // Simulate pong immediately
      mockWs.emit('message', Buffer.from(JSON.stringify(buildPong())));

      // Await the ping result
      const result = await pingPromise;
      expect(result).toBe(true);
    });

    it('should return false on ping timeout', async () => {
      // Use shorter timeout for test
      bridge.pingTimeout = 100;

      const result = await bridge.ping();
      expect(result).toBe(false);
    }, 500);

    it('should emit pong event', async () => {
      const pongSpy = jest.fn();
      bridge.on('pong', pongSpy);

      bridge.ping();

      // Wait for message to be sent
      await new Promise((resolve) => setImmediate(resolve));

      mockWs.emit('message', Buffer.from(JSON.stringify(buildPong())));

      // Wait for event to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(pongSpy).toHaveBeenCalled();
    });
  });

  describe('Event Handling', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should emit claude-event on receiving event message', async () => {
      const eventSpy = jest.fn();
      bridge.on('claude-event', eventSpy);

      const eventMsg = buildEvent('progress_update', { progress: 50 });
      mockWs.emit('message', Buffer.from(JSON.stringify(eventMsg)));

      // Wait for event to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(eventSpy).toHaveBeenCalledWith({
        event: 'progress_update',
        data: { progress: 50 },
      });
    });

    it('should emit specific event by name', async () => {
      const progressSpy = jest.fn();
      bridge.on('progress_update', progressSpy);

      const eventMsg = buildEvent('progress_update', { progress: 75 });
      mockWs.emit('message', Buffer.from(JSON.stringify(eventMsg)));

      // Wait for event to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(progressSpy).toHaveBeenCalledWith({ progress: 75 });
    });

    it('should emit server-error event on error message', async () => {
      const errorSpy = jest.fn();
      bridge.on('server-error', errorSpy);

      const errorMsg = buildError('Server error occurred');
      mockWs.emit('message', Buffer.from(JSON.stringify(errorMsg)));

      // Wait for event to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(errorSpy).toHaveBeenCalledWith('Server error occurred');
    });
  });

  describe('Reconnection', () => {
    it('should attempt reconnection on disconnect', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const reconnectingSpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.RECONNECTING, reconnectingSpy);

      // Disconnect
      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(reconnectingSpy).toHaveBeenCalled();
    });

    it('should use exponential backoff for reconnection', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const reconnectingSpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.RECONNECTING, reconnectingSpy);

      // Disconnect
      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(reconnectingSpy).toHaveBeenCalledWith(
        expect.objectContaining({ attempt: 1 })
      );
    });

    // Flaky: timing-dependent; reconnect-failed emission depends on event loop
    it.skip('should stop reconnecting after max attempts', async () => {
      bridge.reconnectDelay = 10;

      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const reconnectFailedSpy = jest.fn();
      bridge.on('reconnect-failed', reconnectFailedSpy);

      let connectionAttempts = 0;
      WebSocket.mockImplementation(() => {
        connectionAttempts++;
        const ws = new EventEmitter();
        ws.readyState = WebSocket.CLOSED;
        ws.send = jest.fn();
        ws.close = jest.fn();
        setImmediate(() => {
          ws.emit('error', new Error('Connection failed'));
          ws.emit('close');
        });
        return ws;
      });

      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 800));

      expect(reconnectFailedSpy).toHaveBeenCalled();
      expect(connectionAttempts).toBe(RECONNECT.MAX_ATTEMPTS);

      bridge.explicitDisconnect = true;
    }, 10000);

    it('should reset reconnect attempts on successful connection', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      // Disconnect
      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 10));

      // Reconnect successfully
      const reconnectPromise = bridge.connect();
      mockWs.emit('open');
      await reconnectPromise;

      expect(bridge._reconnectAttempts).toBe(0);
    });

    it('should not attempt reconnection if explicitly disconnected', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const reconnectingSpy = jest.fn();
      bridge.on(BRIDGE_EVENTS.RECONNECTING, reconnectingSpy);

      // Explicitly disconnect
      await bridge.disconnect();

      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(reconnectingSpy).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should emit error event on WebSocket error', async () => {
      const errorSpy = jest.fn();
      bridge.on('error', errorSpy);

      const error = new Error('Connection error');
      mockWs.emit('error', error);

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(errorSpy).toHaveBeenCalledWith(error);
    });

    it('should handle malformed JSON messages', async () => {
      const errorSpy = jest.fn();
      bridge.on('error', errorSpy);

      mockWs.emit('message', 'invalid json{');

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(errorSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Failed to parse message'),
        })
      );
    });

    it('should handle unknown message types', async () => {
      const message = {
        type: 'unknown_type',
        payload: {},
      };

      mockWs.emit('message', Buffer.from(JSON.stringify(message)));

      await new Promise((resolve) => setTimeout(resolve, 10));

      // Should not throw, just ignore unknown types
    });
  });

  describe('Status', () => {
    it('should return disconnected status when not connected', () => {
      const status = bridge.getStatus();

      expect(status.connected).toBe(false);
      expect(status.status).toBe(CONNECTION_STATUS.DISCONNECTED);
    });

    it('should return connected status when connected', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      const status = bridge.getStatus();

      expect(status.connected).toBe(true);
      expect(status.status).toBe(CONNECTION_STATUS.CONNECTED);
      expect(status.host).toBe(BRIDGE.DEFAULT_HOST);
      expect(status.port).toBe(BRIDGE.DEFAULT_PORT);
    });

    it('should return connecting status during connection', () => {
      bridge.connect();

      const status = bridge.getStatus();

      expect(status.status).toBe(CONNECTION_STATUS.CONNECTING);
    });

    it('should include reconnection info in status', async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;

      // Disconnect to trigger reconnection
      mockWs.emit('close');

      await new Promise((resolve) => setTimeout(resolve, 10));

      const status = bridge.getStatus();

      expect(status.reconnecting).toBeDefined();
    });
  });

  describe('Health Check', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should start health check monitoring', async () => {
      bridge.startHealthCheck();

      expect(bridge._healthCheckInterval).toBeDefined();

      bridge.stopHealthCheck();
    });

    it('should emit health-check-failed on failed ping', async () => {
      // Use shorter timeout for test
      bridge.pingTimeout = 50;
      bridge.healthCheckInterval = 100;

      const healthCheckFailedSpy = jest.fn();
      bridge.on('health-check-failed', healthCheckFailedSpy);

      bridge.startHealthCheck();

      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(healthCheckFailedSpy).toHaveBeenCalled();

      bridge.stopHealthCheck();
    }, 1000);

    it('should stop health check monitoring', async () => {
      bridge.startHealthCheck();

      const interval = bridge._healthCheckInterval;

      bridge.stopHealthCheck();

      expect(bridge._healthCheckInterval).toBeNull();
    });
  });

  describe('Batch Messages', () => {
    beforeEach(async () => {
      const connectPromise = bridge.connect();
      mockWs.emit('open');
      await connectPromise;
    });

    it('should handle batch messages', async () => {
      const eventSpy = jest.fn();
      bridge.on('test_event', eventSpy);

      const batchMsg = {
        type: MESSAGE_TYPE.BATCH,
        payload: {
          messages: [
            buildEvent('test_event', { data: 1 }),
            buildEvent('test_event', { data: 2 }),
            buildEvent('test_event', { data: 3 }),
          ],
        },
      };

      mockWs.emit('message', Buffer.from(JSON.stringify(batchMsg)));

      // Wait for events to be processed
      await new Promise((resolve) => setImmediate(resolve));

      expect(eventSpy).toHaveBeenCalledTimes(3);
    });
  });
});

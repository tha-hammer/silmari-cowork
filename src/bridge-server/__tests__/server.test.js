'use strict';

const { EventEmitter } = require('events');
const WebSocket = require('ws');
const {
  buildCommand,
  buildPing,
  buildReady,
  buildSuccessResponse,
  buildErrorResponse,
  buildEvent,
  buildError,
  buildPong
} = require('../../common/protocols');
const { MESSAGE_TYPE } = require('../../common/constants');

// Mock ws WebSocket.Server
jest.mock('ws');

// Will be imported after implementation
let BridgeServer;

describe('BridgeServer', () => {
  let server;
  let mockWss;
  let mockClients;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock WebSocket.Server
    mockClients = new Set();
    mockWss = new EventEmitter();
    mockWss.close = jest.fn((callback) => {
      if (callback) callback();
    });
    mockWss.clients = mockClients;

    WebSocket.Server = jest.fn(() => mockWss);

    // Import BridgeServer (will be implemented)
    try {
      BridgeServer = require('../server');
      server = new BridgeServer({ 
        port: 8765, 
        host: '127.0.0.1',
        enableSignalHandlers: false // Disable signal handlers in tests
      });
    } catch (err) {
      // BridgeServer doesn't exist yet - tests will fail until implemented
    }
  });

  afterEach(async () => {
    if (server && typeof server.stop === 'function') {
      await server.stop();
    }
  });

  describe('initialization', () => {
    it('should create a BridgeServer instance', () => {
      expect(server).toBeDefined();
    });

    it('should start WebSocket server on specified port and host', () => {
      expect(WebSocket.Server).toHaveBeenCalledWith({
        host: '127.0.0.1',
        port: 8765
      });
    });

    it('should initialize empty clients set', () => {
      expect(server.clients).toBeDefined();
      expect(server.clients.size).toBe(0);
    });

    it('should use default port and host if not specified', () => {
      const defaultServer = new BridgeServer({ enableSignalHandlers: false });
      expect(WebSocket.Server).toHaveBeenCalledWith({
        host: '127.0.0.1',
        port: 8765
      });
      defaultServer.stop(); // Clean up
    });
  });

  describe('connection handling', () => {
    it('should accept client connections', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();
      mockClient.on = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(server.clients.size).toBe(1);
      expect(server.clients.has(mockClient)).toBe(true);
    });

    it('should send ready message on connection', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(mockClient.send).toHaveBeenCalledWith(
        JSON.stringify(buildReady('connected'))
      );
    });

    it('should register message handler on connection', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();
      mockClient.on = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(mockClient.on).toHaveBeenCalledWith('message', expect.any(Function));
    });

    it('should register close handler on connection', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();
      mockClient.on = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(mockClient.on).toHaveBeenCalledWith('close', expect.any(Function));
    });

    it('should register error handler on connection', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();
      mockClient.on = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(mockClient.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    it('should handle client disconnection', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);
      expect(server.clients.size).toBe(1);

      mockClient.emit('close');
      expect(server.clients.size).toBe(0);
    });
  });

  describe('message handling', () => {
    let mockClient;

    beforeEach(() => {
      mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();
      mockWss.emit('connection', mockClient);
      mockClient.send.mockClear(); // Clear the ready message
    });

    describe('ping message', () => {
      it('should respond to ping with pong', () => {
        const pingMsg = buildPing();
        mockClient.emit('message', JSON.stringify(pingMsg));

        expect(mockClient.send).toHaveBeenCalledWith(
          JSON.stringify(buildPong())
        );
      });
    });

    describe('command message', () => {
      it('should execute command and return success response', async () => {
        const commandMsg = buildCommand(1, 'test_command', { arg: 'value' });
        mockClient.emit('message', JSON.stringify(commandMsg));

        // Wait for async command execution
        await new Promise(resolve => setTimeout(resolve, 10));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"status":"success"')
        );
      });

      it('should return error response for failed command', async () => {
        const commandMsg = buildCommand(2, 'failing_command', {});
        mockClient.emit('message', JSON.stringify(commandMsg));

        await new Promise(resolve => setTimeout(resolve, 10));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"status":"error"')
        );
      });

      it('should include request id in response', async () => {
        const commandMsg = buildCommand(123, 'test_command', {});
        mockClient.emit('message', JSON.stringify(commandMsg));

        await new Promise(resolve => setTimeout(resolve, 10));

        const response = JSON.parse(mockClient.send.mock.calls[0][0]);
        expect(response.payload.id).toBe(123);
      });

      it('should pass command and args to Claude interface', async () => {
        const commandMsg = buildCommand(1, 'analyze', { file: 'test.js' });
        mockClient.emit('message', JSON.stringify(commandMsg));

        await new Promise(resolve => setTimeout(resolve, 10));

        // Verify command was processed (implementation will call claudeInterface)
        expect(mockClient.send).toHaveBeenCalled();
      });
    });

    describe('invalid messages', () => {
      it('should handle invalid JSON gracefully', () => {
        mockClient.emit('message', 'not valid json');

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"type":"error"')
        );
      });

      it('should handle unknown message type', () => {
        const unknownMsg = { type: 'unknown_type', payload: {} };
        mockClient.emit('message', JSON.stringify(unknownMsg));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('Unknown message type')
        );
      });

      it('should handle missing type field', () => {
        const invalidMsg = { payload: {} };
        mockClient.emit('message', JSON.stringify(invalidMsg));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"type":"error"')
        );
      });

      it('should handle missing payload field', () => {
        const invalidMsg = { type: MESSAGE_TYPE.COMMAND };
        mockClient.emit('message', JSON.stringify(invalidMsg));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"type":"error"')
        );
      });

      it('should handle command without id', () => {
        const invalidCmd = { type: MESSAGE_TYPE.COMMAND, payload: { command: 'test' } };
        mockClient.emit('message', JSON.stringify(invalidCmd));

        expect(mockClient.send).toHaveBeenCalledWith(
          expect.stringContaining('"type":"error"')
        );
      });
    });
  });

  describe('message validation', () => {
    it('should validate message structure', () => {
      const validator = server.getValidator();
      expect(validator).toBeDefined();
      expect(typeof validator.validateMessage).toBe('function');
    });

    it('should accept valid command message', () => {
      const validator = server.getValidator();
      const validMsg = buildCommand(1, 'test', {});
      const result = validator.validateMessage(validMsg);
      expect(result.valid).toBe(true);
    });

    it('should reject message without type', () => {
      const validator = server.getValidator();
      const invalidMsg = { payload: {} };
      const result = validator.validateMessage(invalidMsg);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('type');
    });

    it('should reject message without payload', () => {
      const validator = server.getValidator();
      const invalidMsg = { type: MESSAGE_TYPE.COMMAND };
      const result = validator.validateMessage(invalidMsg);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('payload');
    });

    it('should reject command without id', () => {
      const validator = server.getValidator();
      const invalidMsg = {
        type: MESSAGE_TYPE.COMMAND,
        payload: { command: 'test', args: {} }
      };
      const result = validator.validateMessage(invalidMsg);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('id');
    });
  });

  describe('broadcasting', () => {
    it('should broadcast message to all connected clients', () => {
      const client1 = new EventEmitter();
      client1.readyState = WebSocket.OPEN;
      client1.send = jest.fn();

      const client2 = new EventEmitter();
      client2.readyState = WebSocket.OPEN;
      client2.send = jest.fn();

      mockWss.emit('connection', client1);
      mockWss.emit('connection', client2);
      
      client1.send.mockClear();
      client2.send.mockClear();

      const eventMsg = buildEvent('test_event', { data: 'test' });
      server.broadcast(eventMsg);

      expect(client1.send).toHaveBeenCalledWith(JSON.stringify(eventMsg));
      expect(client2.send).toHaveBeenCalledWith(JSON.stringify(eventMsg));
    });

    it('should not send to closed clients', () => {
      const openClient = new EventEmitter();
      openClient.readyState = WebSocket.OPEN;
      openClient.send = jest.fn();

      const closedClient = new EventEmitter();
      closedClient.readyState = WebSocket.CLOSED;
      closedClient.send = jest.fn();

      mockWss.emit('connection', openClient);
      mockWss.emit('connection', closedClient);

      openClient.send.mockClear();
      closedClient.send.mockClear();

      const eventMsg = buildEvent('test_event', { data: 'test' });
      server.broadcast(eventMsg);

      expect(openClient.send).toHaveBeenCalled();
      expect(closedClient.send).not.toHaveBeenCalled();
    });
  });

  describe('Claude Dev interface', () => {
    it('should have Claude interface available', () => {
      expect(server.claudeInterface).toBeDefined();
    });

    it('should execute command via Claude interface', async () => {
      const result = await server.claudeInterface.execute('test_command', { arg: 'value' });
      expect(result).toBeDefined();
    });

    it('should handle Claude interface errors', async () => {
      await expect(
        server.claudeInterface.execute('error_command', {})
      ).rejects.toThrow();
    });
  });

  describe('server lifecycle', () => {
    it('should stop server gracefully', async () => {
      await server.stop();
      expect(mockWss.close).toHaveBeenCalled();
    });

    it('should close all client connections on stop', async () => {
      const client1 = new EventEmitter();
      client1.readyState = WebSocket.OPEN;
      client1.send = jest.fn();
      client1.close = jest.fn();

      mockWss.emit('connection', client1);

      await server.stop();
      expect(client1.close).toHaveBeenCalled();
    });

    it('should handle SIGINT signal when signal handlers are enabled', async () => {
      const signalServer = new BridgeServer({ enableSignalHandlers: true });
      const stopSpy = jest.spyOn(signalServer, 'stop');
      const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
      
      process.emit('SIGINT');
      
      // Wait for async stop to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(stopSpy).toHaveBeenCalled();
      exitSpy.mockRestore();
      await signalServer.stop();
    });

    it('should handle SIGTERM signal when signal handlers are enabled', async () => {
      const signalServer = new BridgeServer({ enableSignalHandlers: true });
      const stopSpy = jest.spyOn(signalServer, 'stop');
      const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
      
      process.emit('SIGTERM');
      
      // Wait for async stop to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(stopSpy).toHaveBeenCalled();
      exitSpy.mockRestore();
      await signalServer.stop();
    });

    it('should wait for server to close before resolving stop', async () => {
      let closeCalled = false;
      mockWss.close = jest.fn((callback) => {
        setTimeout(() => {
          closeCalled = true;
          if (callback) callback();
        }, 10);
      });

      await server.stop();
      expect(closeCalled).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle WebSocket server errors', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Server error');
      mockWss.emit('error', error);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('WebSocket server error'),
        error
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle client WebSocket errors', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);

      const error = new Error('Client error');
      mockClient.emit('error', error);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('WebSocket error'),
        error
      );

      consoleErrorSpy.mockRestore();
    });

    it('should not crash on send errors', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn(() => {
        throw new Error('Send failed');
      });

      mockWss.emit('connection', mockClient);

      // Should not throw
      expect(() => {
        server.broadcast(buildEvent('test', {}));
      }).not.toThrow();
    });
  });

  describe('logging', () => {
    let consoleLogSpy;

    beforeEach(() => {
      consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    });

    afterEach(() => {
      consoleLogSpy.mockRestore();
    });

    it('should log server start', async () => {
      const logServer = new BridgeServer({ port: 8765, host: '127.0.0.1', enableSignalHandlers: false });
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Claude Bridge Server listening')
      );
      
      await logServer.stop(); // Clean up
    });

    it('should log client connections', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Client connected')
      );
    });

    it('should log client disconnections', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);
      mockClient.emit('close');

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Client disconnected')
      );
    });

    it('should log received messages', () => {
      const mockClient = new EventEmitter();
      mockClient.readyState = WebSocket.OPEN;
      mockClient.send = jest.fn();

      mockWss.emit('connection', mockClient);
      
      const pingMsg = buildPing();
      mockClient.emit('message', JSON.stringify(pingMsg));

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Received message'),
        MESSAGE_TYPE.PING
      );
    });

    it('should log server stop', async () => {
      await server.stop();

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Claude Bridge Server stopped')
      );
    });
  });
});

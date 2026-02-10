'use strict';

const WebSocket = require('ws');
const {
  buildReady,
  buildSuccessResponse,
  buildErrorResponse,
  buildPong,
  buildError
} = require('../common/protocols');
const { MESSAGE_TYPE } = require('../common/constants');
const MessageValidator = require('./message-validator');
const ClaudeDevInterface = require('./claude-interface');

/**
 * BridgeServer manages WebSocket connections between the Electron app and Claude Dev
 */
class BridgeServer {
  /**
   * Create a new BridgeServer
   * @param {object} options - Server options
   * @param {string} options.host - Host to bind to (default: '127.0.0.1')
   * @param {number} options.port - Port to listen on (default: 8765)
   * @param {boolean} options.enableSignalHandlers - Enable SIGINT/SIGTERM handlers (default: true)
   */
  constructor(options = {}) {
    this.host = options.host || '127.0.0.1';
    this.port = options.port || 8765;
    this.enableSignalHandlers = options.enableSignalHandlers !== false;
    this.clients = new Set();
    this.validator = new MessageValidator();
    this.claudeInterface = new ClaudeDevInterface();
    this.signalHandlers = { SIGINT: null, SIGTERM: null };

    // Create WebSocket server
    this.wss = new WebSocket.Server({
      host: this.host,
      port: this.port
    });

    // Setup server event handlers
    this._setupServerHandlers();

    console.log(`Claude Bridge Server listening on ${this.host}:${this.port}`);
  }

  /**
   * Setup WebSocket server event handlers
   * @private
   */
  _setupServerHandlers() {
    this.wss.on('connection', (ws) => this._handleConnection(ws));
    this.wss.on('error', (error) => {
      console.error('WebSocket server error:', error);
    });

    // Setup signal handlers for graceful shutdown (only if enabled)
    if (this.enableSignalHandlers) {
      this.signalHandlers.SIGINT = () => this._handleSignal('SIGINT');
      this.signalHandlers.SIGTERM = () => this._handleSignal('SIGTERM');
      process.on('SIGINT', this.signalHandlers.SIGINT);
      process.on('SIGTERM', this.signalHandlers.SIGTERM);
    }
  }

  /**
   * Handle new WebSocket connection
   * @private
   * @param {WebSocket} ws - WebSocket client
   */
  _handleConnection(ws) {
    console.log('Client connected');

    // Add client to set
    this.clients.add(ws);

    // Send ready message
    this._sendMessage(ws, buildReady('connected'));

    // Setup client event handlers
    ws.on('message', (data) => this._handleMessage(ws, data));
    ws.on('close', () => this._handleClose(ws));
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  /**
   * Handle incoming message
   * @private
   * @param {WebSocket} ws - WebSocket client
   * @param {Buffer|string} data - Message data
   */
  async _handleMessage(ws, data) {
    try {
      // Parse JSON message
      const message = JSON.parse(data.toString());
      
      console.log('Received message:', message.type);

      // Validate message
      const validation = this.validator.validateMessage(message);
      if (!validation.valid) {
        this._sendMessage(ws, buildError(validation.error));
        return;
      }

      // Handle message based on type
      switch (message.type) {
        case MESSAGE_TYPE.PING:
          this._handlePing(ws);
          break;
        case MESSAGE_TYPE.COMMAND:
          await this._handleCommand(ws, message.payload);
          break;
        default:
          this._sendMessage(ws, buildError(`Unknown message type: ${message.type}`));
      }
    } catch (error) {
      console.error('Message handling error:', error);
      this._sendMessage(ws, buildError(error.message));
    }
  }

  /**
   * Handle ping message
   * @private
   * @param {WebSocket} ws - WebSocket client
   */
  _handlePing(ws) {
    this._sendMessage(ws, buildPong());
  }

  /**
   * Handle command message
   * @private
   * @param {WebSocket} ws - WebSocket client
   * @param {object} payload - Command payload
   */
  async _handleCommand(ws, payload) {
    const { id, command, args } = payload;

    try {
      // Execute command via Claude interface
      const result = await this.claudeInterface.execute(command, args);

      // Send success response
      this._sendMessage(ws, buildSuccessResponse(id, result));
    } catch (error) {
      // Send error response
      this._sendMessage(ws, buildErrorResponse(id, error.message));
    }
  }

  /**
   * Handle client disconnect
   * @private
   * @param {WebSocket} ws - WebSocket client
   */
  _handleClose(ws) {
    console.log('Client disconnected');
    this.clients.delete(ws);
  }

  /**
   * Handle process signals for graceful shutdown
   * @private
   * @param {string} signal - Signal name
   */
  async _handleSignal(signal) {
    console.log(`Received ${signal}, shutting down gracefully...`);
    await this.stop();
    process.exit(0);
  }

  /**
   * Send a message to a client
   * @private
   * @param {WebSocket} ws - WebSocket client
   * @param {object} message - Message object
   */
  _sendMessage(ws, message) {
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }

  /**
   * Broadcast a message to all connected clients
   * @param {object} message - Message object
   */
  broadcast(message) {
    const messageStr = JSON.stringify(message);
    
    for (const client of this.clients) {
      try {
        if (client.readyState === WebSocket.OPEN) {
          client.send(messageStr);
        }
      } catch (error) {
        console.error('Error broadcasting to client:', error);
      }
    }
  }

  /**
   * Get the message validator instance
   * @returns {MessageValidator} Validator instance
   */
  getValidator() {
    return this.validator;
  }

  /**
   * Stop the server gracefully
   * @returns {Promise<void>}
   */
  async stop() {
    console.log('Claude Bridge Server stopping...');

    // Remove signal handlers if they were registered
    if (this.enableSignalHandlers) {
      if (this.signalHandlers.SIGINT) {
        process.removeListener('SIGINT', this.signalHandlers.SIGINT);
      }
      if (this.signalHandlers.SIGTERM) {
        process.removeListener('SIGTERM', this.signalHandlers.SIGTERM);
      }
    }

    // Close all client connections
    for (const client of this.clients) {
      try {
        if (client.readyState === WebSocket.OPEN && typeof client.close === 'function') {
          client.close();
        }
      } catch (error) {
        console.error('Error closing client connection:', error);
      }
    }

    // Close the server
    return new Promise((resolve) => {
      this.wss.close(() => {
        console.log('Claude Bridge Server stopped');
        resolve();
      });
    });
  }
}

module.exports = BridgeServer;

/**
 * Claude Bridge Client
 *
 * WebSocket client that connects to the bridge server running in WSL2.
 * Handles command execution, events, reconnection, and health monitoring.
 */

const { EventEmitter } = require('events');
const WebSocket = require('ws');
const {
  buildCommand,
  buildPing,
  isResponse,
  isSuccessResponse,
  isErrorResponse,
  isEvent,
} = require('../common/protocols');
const { BRIDGE_EVENTS } = require('../common/events');
const { createBridgeError, ERROR_CODES } = require('../common/errors');
const {
  BRIDGE,
  TIMEOUTS,
  RECONNECT,
  CONNECTION_STATUS,
  MESSAGE_TYPE,
} = require('../common/constants');

/**
 * ClaudeBridge - WebSocket client for bridge communication
 * @extends EventEmitter
 *
 * Events:
 * - 'connected': WebSocket connection established
 * - 'disconnected': WebSocket connection closed
 * - 'ready': Server sent ready message
 * - 'claude-event': Event from Claude (payload: { event, data })
 * - 'pong': Pong received from server
 * - 'server-error': Server sent error message
 * - 'error': WebSocket error or parse error
 * - 'reconnecting': Attempting to reconnect (payload: { attempt, delay })
 * - 'reconnect-failed': Max reconnection attempts reached
 * - 'health-check-failed': Health check ping failed
 * - '<event-name>': Specific event emitted by name (e.g., 'progress_update')
 */
class ClaudeBridge extends EventEmitter {
  /**
   * Create a ClaudeBridge instance
   * @param {Object} options - Configuration options
   * @param {string} options.host - Bridge server host (default: 127.0.0.1)
   * @param {number} options.port - Bridge server port (default: 8765)
   */
  constructor(options = {}) {
    super();

    this.host = options.host || BRIDGE.DEFAULT_HOST;
    this.port = options.port || BRIDGE.DEFAULT_PORT;

    this.ws = null;
    this.connected = false;
    this.connecting = false;
    this.explicitDisconnect = false;

    // Message handling
    this._nextId = 1;
    this._pendingResponses = new Map(); // id -> { resolve, reject, timeout }
    this._messageQueue = [];

    // Reconnection
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this.reconnectDelay = RECONNECT.RETRY_BASE_DELAY;

    // Health check
    this._healthCheckInterval = null;
    this.healthCheckInterval = TIMEOUTS.HEALTH_CHECK_INTERVAL;

    // Timeouts
    this.commandTimeout = TIMEOUTS.COMMAND;
    this.pingTimeout = TIMEOUTS.PING;

    // Ping/pong
    this._pingResolve = null;
  }

  /**
   * Connect to the bridge server
   * @returns {Promise<void>} Resolves on successful connection
   */
  connect() {
    return new Promise((resolve, reject) => {
      if (this.connected) {
        resolve();
        return;
      }

      this.connecting = true;
      this.explicitDisconnect = false;

      this.emit(BRIDGE_EVENTS.STATUS_CHANGE, {
        status: CONNECTION_STATUS.CONNECTING,
      });

      const url = `ws://${this.host}:${this.port}`;
      this.ws = new WebSocket(url);

      // Connection opened
      this.ws.on('open', () => {
        this.connected = true;
        this.connecting = false;
        this._reconnectAttempts = 0;

        this.emit(BRIDGE_EVENTS.CONNECTED);
        this.emit(BRIDGE_EVENTS.STATUS_CHANGE, {
          status: CONNECTION_STATUS.CONNECTED,
        });

        // Process queued messages
        this._processMessageQueue();

        resolve();
      });

      // Message received
      this.ws.on('message', (data) => {
        this._handleMessage(data);
      });

      // Connection closed
      this.ws.on('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.connecting = false;

        if (wasConnected) {
          this.emit(BRIDGE_EVENTS.DISCONNECTED);
          this.emit(BRIDGE_EVENTS.STATUS_CHANGE, {
            status: CONNECTION_STATUS.DISCONNECTED,
          });

          // Reject all pending responses
          this._rejectAllPending('Connection closed');

          // Attempt reconnection if not explicitly disconnected
          if (!this.explicitDisconnect) {
            this._attemptReconnect();
          }
        }
      });

      // Connection error
      this.ws.on('error', (error) => {
        this.emit('error', error);

        if (!this.connected) {
          this.connecting = false;
          reject(error);
        }
      });
    });
  }

  /**
   * Disconnect from the bridge server
   * @returns {Promise<void>}
   */
  async disconnect() {
    this.explicitDisconnect = true;

    // Stop reconnection attempts
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }

    // Stop health check
    this.stopHealthCheck();

    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.connected = false;
    this.connecting = false;

    // Reject all pending responses
    this._rejectAllPending('Disconnected');
  }

  /**
   * Send a command to the bridge server
   * @param {string} command - Command name
   * @param {Object} args - Command arguments
   * @returns {Promise<any>} Resolves with command result
   */
  sendCommand(command, args = {}) {
    return new Promise((resolve, reject) => {
      const id = this._nextId++;
      const message = buildCommand(id, command, args);

      // Set timeout
      const timeout = setTimeout(() => {
        this._pendingResponses.delete(id);
        reject(
          createBridgeError('COMMAND_TIMEOUT', 'Command timeout', {
            code: ERROR_CODES.BRIDGE.COMMAND_TIMEOUT,
            recoverable: true,
          })
        );
      }, this.commandTimeout);

      // Store pending response
      this._pendingResponses.set(id, { resolve, reject, timeout });

      // Send or queue message
      this._sendMessage(message);
    });
  }

  /**
   * Send a ping to the bridge server
   * @returns {Promise<boolean>} Resolves with true if pong received, false on timeout
   */
  ping() {
    return new Promise((resolve) => {
      const message = buildPing();

      // Set timeout
      const timeout = setTimeout(() => {
        this._pingResolve = null;
        resolve(false);
      }, this.pingTimeout);

      // Store resolve function
      this._pingResolve = () => {
        clearTimeout(timeout);
        resolve(true);
      };

      // Send message
      this._sendMessage(message);
    });
  }

  /**
   * Get connection status
   * @returns {Object} Status object
   */
  getStatus() {
    return {
      connected: this.connected,
      status: this.connecting
        ? CONNECTION_STATUS.CONNECTING
        : this.connected
        ? CONNECTION_STATUS.CONNECTED
        : CONNECTION_STATUS.DISCONNECTED,
      host: this.host,
      port: this.port,
      reconnecting: this._reconnectTimer !== null,
      reconnectAttempts: this._reconnectAttempts,
    };
  }

  /**
   * Start health check monitoring
   */
  startHealthCheck() {
    if (this._healthCheckInterval) {
      return;
    }

    this._healthCheckInterval = setInterval(async () => {
      const success = await this.ping();
      if (!success) {
        this.emit('health-check-failed');
      }
    }, this.healthCheckInterval);
  }

  /**
   * Stop health check monitoring
   */
  stopHealthCheck() {
    if (this._healthCheckInterval) {
      clearInterval(this._healthCheckInterval);
      this._healthCheckInterval = null;
    }
  }

  /**
   * Handle incoming WebSocket message
   * @private
   * @param {Buffer|string} data - Message data
   */
  _handleMessage(data) {
    try {
      const message = JSON.parse(data.toString());

      // Handle batch messages
      if (message.type === MESSAGE_TYPE.BATCH) {
        if (message.payload && Array.isArray(message.payload.messages)) {
          message.payload.messages.forEach((msg) => this._processMessage(msg));
        }
        return;
      }

      this._processMessage(message);
    } catch (error) {
      this.emit(
        'error',
        new Error(`Failed to parse message: ${error.message}`)
      );
    }
  }

  /**
   * Process a single message
   * @private
   * @param {Object} message - Parsed message object
   */
  _processMessage(message) {
    const { type, payload } = message;

    switch (type) {
      case MESSAGE_TYPE.READY:
        this.emit(BRIDGE_EVENTS.STATUS_CHANGE, {
          status: CONNECTION_STATUS.CONNECTED,
        });
        break;

      case MESSAGE_TYPE.RESPONSE:
        this._handleResponse(message);
        break;

      case MESSAGE_TYPE.EVENT:
        this._handleEvent(payload);
        break;

      case MESSAGE_TYPE.ERROR:
        this.emit('server-error', payload.error);
        break;

      case MESSAGE_TYPE.PONG:
        this._handlePong();
        break;

      default:
        // Unknown message type - ignore
        break;
    }
  }

  /**
   * Handle command response
   * @private
   * @param {Object} message - Response message
   */
  _handleResponse(message) {
    const { id } = message.payload;
    const pending = this._pendingResponses.get(id);

    if (!pending) {
      return;
    }

    // Clear timeout
    clearTimeout(pending.timeout);
    this._pendingResponses.delete(id);

    // Resolve or reject based on response status
    if (isSuccessResponse(message)) {
      pending.resolve(message.payload.result);
    } else if (isErrorResponse(message)) {
      pending.reject(new Error(message.payload.error));
    }
  }

  /**
   * Handle event message
   * @private
   * @param {Object} payload - Event payload
   */
  _handleEvent(payload) {
    const { event, data } = payload;

    // Emit generic claude-event
    this.emit('claude-event', { event, data });

    // Emit specific event by name
    this.emit(event, data);
  }

  /**
   * Handle pong message
   * @private
   */
  _handlePong() {
    if (this._pingResolve) {
      this._pingResolve();
      this._pingResolve = null;
    }

    this.emit('pong');
  }

  /**
   * Send a message to the server
   * @private
   * @param {Object} message - Message object
   */
  _sendMessage(message) {
    // Queue if not connected or WebSocket not ready
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this._messageQueue.push(message);
      return;
    }

    try {
      this.ws.send(JSON.stringify(message));
    } catch (error) {
      this.emit('error', error);
    }
  }

  /**
   * Process queued messages
   * @private
   */
  _processMessageQueue() {
    while (this._messageQueue.length > 0 && this.ws.readyState === WebSocket.OPEN) {
      const message = this._messageQueue.shift();
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        this.emit('error', error);
        // Re-queue on error
        this._messageQueue.unshift(message);
        break;
      }
    }
  }

  /**
   * Reject all pending responses
   * @private
   * @param {string} reason - Rejection reason
   */
  _rejectAllPending(reason) {
    for (const [id, pending] of this._pendingResponses) {
      clearTimeout(pending.timeout);
      pending.reject(new Error(reason));
    }
    this._pendingResponses.clear();
  }

  /**
   * Attempt to reconnect to the server
   * @private
   */
  _attemptReconnect() {
    if (this.explicitDisconnect) {
      return;
    }

    if (this._reconnectAttempts >= RECONNECT.MAX_ATTEMPTS) {
      this.emit('reconnect-failed');
      return;
    }

    this._reconnectAttempts++;

    // Calculate delay with exponential backoff
    const delay = this.reconnectDelay * this._reconnectAttempts;

    this.emit(BRIDGE_EVENTS.RECONNECTING, {
      attempt: this._reconnectAttempts,
      delay,
    });

    this._reconnectTimer = setTimeout(async () => {
      this._reconnectTimer = null;

      try {
        await this.connect();
      } catch (error) {
        // Connection failed, will trigger another reconnect via close event
        this.emit('error', error);
      }
    }, delay);
  }
}

module.exports = ClaudeBridge;

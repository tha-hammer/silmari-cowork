'use strict';

const { MESSAGE_TYPE, RESPONSE_STATUS } = require('./constants');

/**
 * Build a command message (Client → Server)
 * @param {number} id - Request ID for correlation
 * @param {string} command - Command name
 * @param {object} args - Command arguments
 * @returns {object} Command message
 */
function buildCommand(id, command, args = {}) {
  return {
    type: MESSAGE_TYPE.COMMAND,
    payload: {
      id,
      command,
      args
    }
  };
}

/**
 * Build a ping message (Client → Server)
 * @returns {object} Ping message
 */
function buildPing() {
  return {
    type: MESSAGE_TYPE.PING,
    payload: {}
  };
}

/**
 * Build a ready message (Server → Client)
 * @param {string} status - Connection status
 * @returns {object} Ready message
 */
function buildReady(status = 'connected') {
  return {
    type: MESSAGE_TYPE.READY,
    payload: { status }
  };
}

/**
 * Build a success response message (Server → Client)
 * @param {number} id - Request ID that this responds to
 * @param {*} result - Command result
 * @returns {object} Response message
 */
function buildSuccessResponse(id, result) {
  return {
    type: MESSAGE_TYPE.RESPONSE,
    payload: {
      id,
      status: RESPONSE_STATUS.SUCCESS,
      result
    }
  };
}

/**
 * Build an error response message (Server → Client)
 * @param {number} id - Request ID that this responds to
 * @param {string} error - Error message
 * @returns {object} Response message
 */
function buildErrorResponse(id, error) {
  return {
    type: MESSAGE_TYPE.RESPONSE,
    payload: {
      id,
      status: RESPONSE_STATUS.ERROR,
      error
    }
  };
}

/**
 * Build an event message (Server → Client)
 * @param {string} event - Event name
 * @param {object} data - Event data
 * @returns {object} Event message
 */
function buildEvent(event, data = {}) {
  return {
    type: MESSAGE_TYPE.EVENT,
    payload: {
      event,
      data
    }
  };
}

/**
 * Build an error message (Server → Client)
 * @param {string} error - Error message
 * @returns {object} Error message
 */
function buildError(error) {
  return {
    type: MESSAGE_TYPE.ERROR,
    payload: { error }
  };
}

/**
 * Build a pong message (Server → Client)
 * @returns {object} Pong message
 */
function buildPong() {
  return {
    type: MESSAGE_TYPE.PONG,
    payload: {}
  };
}

/**
 * Build a batch message (Server → Client)
 * @param {Array} messages - Array of messages
 * @returns {object} Batch message
 */
function buildBatch(messages) {
  return {
    type: MESSAGE_TYPE.BATCH,
    payload: { messages }
  };
}

/**
 * Validate message structure
 * @param {object} message - Message to validate
 * @returns {boolean} True if valid
 * @throws {Error} If message is invalid
 */
function validateMessage(message) {
  if (!message || typeof message !== 'object') {
    throw new Error('Message must be an object');
  }
  
  if (!message.type || typeof message.type !== 'string') {
    throw new Error('Message must have a type field');
  }
  
  if (!Object.values(MESSAGE_TYPE).includes(message.type)) {
    throw new Error(`Invalid message type: ${message.type}`);
  }
  
  if (!message.payload || typeof message.payload !== 'object') {
    throw new Error('Message must have a payload field');
  }
  
  // Type-specific validation
  switch (message.type) {
    case MESSAGE_TYPE.COMMAND:
      if (typeof message.payload.id !== 'number') {
        throw new Error('Command message must have numeric id');
      }
      if (!message.payload.command || typeof message.payload.command !== 'string') {
        throw new Error('Command message must have command field');
      }
      break;
      
    case MESSAGE_TYPE.RESPONSE:
      if (typeof message.payload.id !== 'number') {
        throw new Error('Response message must have numeric id');
      }
      if (!message.payload.status || 
          !Object.values(RESPONSE_STATUS).includes(message.payload.status)) {
        throw new Error('Response message must have valid status');
      }
      break;
      
    case MESSAGE_TYPE.EVENT:
      if (!message.payload.event || typeof message.payload.event !== 'string') {
        throw new Error('Event message must have event field');
      }
      break;
      
    case MESSAGE_TYPE.ERROR:
      if (!message.payload.error || typeof message.payload.error !== 'string') {
        throw new Error('Error message must have error field');
      }
      break;
  }
  
  return true;
}

/**
 * Check if a message is a command
 * @param {object} message - Message to check
 * @returns {boolean} True if command
 */
function isCommand(message) {
  return !!(message && message.type === MESSAGE_TYPE.COMMAND);
}

/**
 * Check if a message is a response
 * @param {object} message - Message to check
 * @returns {boolean} True if response
 */
function isResponse(message) {
  return !!(message && message.type === MESSAGE_TYPE.RESPONSE);
}

/**
 * Check if a message is an event
 * @param {object} message - Message to check
 * @returns {boolean} True if event
 */
function isEvent(message) {
  return !!(message && message.type === MESSAGE_TYPE.EVENT);
}

/**
 * Check if a response is successful
 * @param {object} message - Response message
 * @returns {boolean} True if successful
 */
function isSuccessResponse(message) {
  return isResponse(message) && 
         message.payload.status === RESPONSE_STATUS.SUCCESS;
}

/**
 * Check if a response is an error
 * @param {object} message - Response message
 * @returns {boolean} True if error
 */
function isErrorResponse(message) {
  return isResponse(message) && 
         message.payload.status === RESPONSE_STATUS.ERROR;
}

module.exports = {
  // Message builders
  buildCommand,
  buildPing,
  buildReady,
  buildSuccessResponse,
  buildErrorResponse,
  buildEvent,
  buildError,
  buildPong,
  buildBatch,
  
  // Validation
  validateMessage,
  
  // Type checkers
  isCommand,
  isResponse,
  isEvent,
  isSuccessResponse,
  isErrorResponse
};

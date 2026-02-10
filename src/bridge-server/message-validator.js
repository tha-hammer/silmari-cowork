'use strict';

const { MESSAGE_TYPE } = require('../common/constants');

/**
 * MessageValidator validates incoming WebSocket messages
 */
class MessageValidator {
  /**
   * Validate a message structure
   * @param {object} message - Message to validate
   * @returns {{valid: boolean, error?: string}} Validation result
   */
  validateMessage(message) {
    // Check if message is an object
    if (!message || typeof message !== 'object') {
      return {
        valid: false,
        error: 'Message must be an object'
      };
    }

    // Check required fields
    if (!message.type) {
      return {
        valid: false,
        error: 'Message must have a type field'
      };
    }

    if (message.payload === undefined) {
      return {
        valid: false,
        error: 'Message must have a payload field'
      };
    }

    // Validate based on message type
    switch (message.type) {
      case MESSAGE_TYPE.COMMAND:
        return this._validateCommand(message);
      case MESSAGE_TYPE.PING:
        return this._validatePing(message);
      default:
        // Unknown types are allowed but will be handled by message handler
        return { valid: true };
    }
  }

  /**
   * Validate command message
   * @private
   * @param {object} message - Command message
   * @returns {{valid: boolean, error?: string}} Validation result
   */
  _validateCommand(message) {
    const { payload } = message;

    if (!payload.id) {
      return {
        valid: false,
        error: 'Command message must have id in payload'
      };
    }

    if (!payload.command) {
      return {
        valid: false,
        error: 'Command message must have command in payload'
      };
    }

    if (payload.args === undefined) {
      return {
        valid: false,
        error: 'Command message must have args in payload'
      };
    }

    return { valid: true };
  }

  /**
   * Validate ping message
   * @private
   * @param {object} message - Ping message
   * @returns {{valid: boolean, error?: string}} Validation result
   */
  _validatePing(message) {
    // Ping messages just need type and payload (payload can be empty)
    return { valid: true };
  }
}

module.exports = MessageValidator;

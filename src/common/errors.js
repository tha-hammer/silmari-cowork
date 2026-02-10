'use strict';

/**
 * Base error class for all Silmari application errors
 */
class SilmariError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'SilmariError';
    this.code = options.code || 'UNKNOWN';
    this.recoverable = options.recoverable !== undefined ? options.recoverable : false;
    
    if (options.cause) {
      this.cause = options.cause;
    }
    
    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      recoverable: this.recoverable,
      stack: this.stack
    };
  }
}

/**
 * WSL2 management errors
 */
class WSL2Error extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'WSL2Error';
  }
}

/**
 * Communication bridge errors
 */
class BridgeError extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'BridgeError';
  }
}

/**
 * Configuration errors
 */
class ConfigError extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'ConfigError';
  }
}

/**
 * Validation errors (user input, etc.)
 */
class ValidationError extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'ValidationError';
    this.code = options.code || 'VALIDATION_ERROR';
  }
}

/**
 * Security-related errors
 */
class SecurityError extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'SecurityError';
  }
}

/**
 * Setup and lifecycle errors
 */
class SetupError extends SilmariError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'SetupError';
  }
}

/**
 * Error codes organized by domain
 */
const ERROR_CODES = {
  // WSL2 Management
  WSL: {
    COMMAND_NOT_FOUND: 'WSL_COMMAND_NOT_FOUND',
    ADMIN_REQUIRED: 'WSL_ADMIN_REQUIRED',
    INSTALL_FAILED: 'WSL_INSTALL_FAILED',
    UBUNTU_EXISTS: 'WSL_UBUNTU_EXISTS',
    INVALID_USERNAME: 'WSL_INVALID_USERNAME',
    PASSWORD_REJECTED: 'WSL_PASSWORD_REJECTED',
    BOOTSTRAP_FAILED: 'WSL_BOOTSTRAP_FAILED',
    RECOVERY_FAILED: 'WSL_RECOVERY_FAILED',
    DISTRO_NOT_FOUND: 'WSL_DISTRO_NOT_FOUND',
    HEALTH_CHECK_FAILED: 'WSL_HEALTH_CHECK_FAILED'
  },
  
  // Communication Bridge
  BRIDGE: {
    CONNECTION_REFUSED: 'BRIDGE_CONNECTION_REFUSED',
    TIMEOUT: 'BRIDGE_TIMEOUT',
    COMMAND_TIMEOUT: 'BRIDGE_COMMAND_TIMEOUT',
    HEALTH_CHECK_FAILED: 'BRIDGE_HEALTH_CHECK_FAILED',
    RECONNECT_FAILED: 'BRIDGE_RECONNECT_FAILED',
    UNKNOWN_MESSAGE: 'BRIDGE_UNKNOWN_MESSAGE',
    INVALID_RESPONSE: 'BRIDGE_INVALID_RESPONSE'
  },
  
  // Configuration
  CONFIG: {
    SCHEMA_VIOLATION: 'CONFIG_SCHEMA_VIOLATION',
    INVALID_PORT: 'CONFIG_INVALID_PORT',
    INVALID_VALUE: 'CONFIG_INVALID_VALUE',
    MIGRATION_FAILED: 'CONFIG_MIGRATION_FAILED'
  },
  
  // User Management
  USER: {
    ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
    RESERVED: 'USER_RESERVED',
    CREATION_FAILED: 'USER_CREATION_FAILED',
    CANNOT_DELETE_ROOT: 'CANNOT_DELETE_ROOT',
    VALIDATION_USERNAME: 'VALIDATION_USERNAME',
    VALIDATION_PASSWORD: 'VALIDATION_PASSWORD',
    PASSWORD_MISMATCH: 'PASSWORD_MISMATCH'
  },
  
  // Security
  SECURITY: {
    INVALID_MESSAGE_STRUCTURE: 'INVALID_MESSAGE_STRUCTURE',
    INVALID_MESSAGE_TYPE: 'INVALID_MESSAGE_TYPE',
    DANGEROUS_CHARACTER: 'DANGEROUS_CHARACTER',
    PATH_TRAVERSAL: 'PATH_TRAVERSAL',
    ACCESS_OUTSIDE_WORKSPACE: 'ACCESS_OUTSIDE_WORKSPACE',
    UNAUTHORIZED: 'UNAUTHORIZED'
  },
  
  // Application Lifecycle
  SETUP: {
    CANCELLED: 'SETUP_CANCELLED',
    FAILED: 'SETUP_FAILED',
    INCOMPLETE: 'SETUP_INCOMPLETE'
  }
};

/**
 * Factory functions for creating specific errors
 */
function createWSL2Error(code, message, options = {}) {
  return new WSL2Error(message, { ...options, code: ERROR_CODES.WSL[code] || code });
}

function createBridgeError(code, message, options = {}) {
  return new BridgeError(message, { ...options, code: ERROR_CODES.BRIDGE[code] || code });
}

function createConfigError(code, message, options = {}) {
  return new ConfigError(message, { ...options, code: ERROR_CODES.CONFIG[code] || code });
}

function createValidationError(code, message, options = {}) {
  return new ValidationError(message, { ...options, code: ERROR_CODES.USER[code] || code });
}

function createSecurityError(code, message, options = {}) {
  return new SecurityError(message, { ...options, code: ERROR_CODES.SECURITY[code] || code });
}

function createSetupError(code, message, options = {}) {
  return new SetupError(message, { ...options, code: ERROR_CODES.SETUP[code] || code });
}

/**
 * Check if an error is recoverable
 */
function isRecoverable(error) {
  return !!(error && error.recoverable === true);
}

/**
 * Sanitize error for logging (remove sensitive data)
 */
function sanitizeError(error) {
  if (!error) return null;
  
  const sanitized = {
    name: error.name,
    message: error.message,
    code: error.code,
    recoverable: error.recoverable
  };
  
  // Remove stack in production
  if (process.env.NODE_ENV !== 'production') {
    sanitized.stack = error.stack;
  }
  
  return sanitized;
}

module.exports = {
  // Error classes
  SilmariError,
  WSL2Error,
  BridgeError,
  ConfigError,
  ValidationError,
  SecurityError,
  SetupError,
  
  // Error codes
  ERROR_CODES,
  
  // Factory functions
  createWSL2Error,
  createBridgeError,
  createConfigError,
  createValidationError,
  createSecurityError,
  createSetupError,
  
  // Utilities
  isRecoverable,
  sanitizeError
};

'use strict';

const {
  SilmariError,
  WSL2Error,
  BridgeError,
  ConfigError,
  ValidationError,
  SecurityError,
  SetupError,
  ERROR_CODES,
  createWSL2Error,
  createBridgeError,
  createConfigError,
  createValidationError,
  createSecurityError,
  createSetupError,
  isRecoverable,
  sanitizeError
} = require('../errors');

describe('Error classes', () => {
  describe('SilmariError', () => {
    it('should create base error with message', () => {
      const error = new SilmariError('Test error');
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('SilmariError');
      expect(error.code).toBe('UNKNOWN');
      expect(error.recoverable).toBe(false);
    });

    it('should accept options', () => {
      const error = new SilmariError('Test error', {
        code: 'TEST_CODE',
        recoverable: true
      });
      expect(error.code).toBe('TEST_CODE');
      expect(error.recoverable).toBe(true);
    });

    it('should capture cause', () => {
      const cause = new Error('Original error');
      const error = new SilmariError('Wrapped error', { cause });
      expect(error.cause).toBe(cause);
    });

    it('should serialize to JSON', () => {
      const error = new SilmariError('Test error', {
        code: 'TEST_CODE',
        recoverable: true
      });
      const json = error.toJSON();
      expect(json).toHaveProperty('name', 'SilmariError');
      expect(json).toHaveProperty('message', 'Test error');
      expect(json).toHaveProperty('code', 'TEST_CODE');
      expect(json).toHaveProperty('recoverable', true);
      expect(json).toHaveProperty('stack');
    });
  });

  describe('Domain-specific errors', () => {
    it('should create WSL2Error', () => {
      const error = new WSL2Error('WSL error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('WSL2Error');
    });

    it('should create BridgeError', () => {
      const error = new BridgeError('Bridge error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('BridgeError');
    });

    it('should create ConfigError', () => {
      const error = new ConfigError('Config error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('ConfigError');
    });

    it('should create ValidationError', () => {
      const error = new ValidationError('Validation error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('ValidationError');
      expect(error.code).toBe('VALIDATION_ERROR');
    });

    it('should create SecurityError', () => {
      const error = new SecurityError('Security error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('SecurityError');
    });

    it('should create SetupError', () => {
      const error = new SetupError('Setup error');
      expect(error).toBeInstanceOf(SilmariError);
      expect(error.name).toBe('SetupError');
    });
  });
});

describe('ERROR_CODES', () => {
  it('should export WSL error codes', () => {
    expect(ERROR_CODES.WSL).toBeDefined();
    expect(ERROR_CODES.WSL.COMMAND_NOT_FOUND).toBe('WSL_COMMAND_NOT_FOUND');
    expect(ERROR_CODES.WSL.ADMIN_REQUIRED).toBe('WSL_ADMIN_REQUIRED');
  });

  it('should export BRIDGE error codes', () => {
    expect(ERROR_CODES.BRIDGE).toBeDefined();
    expect(ERROR_CODES.BRIDGE.CONNECTION_REFUSED).toBe('BRIDGE_CONNECTION_REFUSED');
    expect(ERROR_CODES.BRIDGE.TIMEOUT).toBe('BRIDGE_TIMEOUT');
  });

  it('should export CONFIG error codes', () => {
    expect(ERROR_CODES.CONFIG).toBeDefined();
    expect(ERROR_CODES.CONFIG.SCHEMA_VIOLATION).toBe('CONFIG_SCHEMA_VIOLATION');
  });

  it('should export USER error codes', () => {
    expect(ERROR_CODES.USER).toBeDefined();
    expect(ERROR_CODES.USER.ALREADY_EXISTS).toBe('USER_ALREADY_EXISTS');
    expect(ERROR_CODES.USER.RESERVED).toBe('USER_RESERVED');
  });

  it('should export SECURITY error codes', () => {
    expect(ERROR_CODES.SECURITY).toBeDefined();
    expect(ERROR_CODES.SECURITY.INVALID_MESSAGE_STRUCTURE).toBe('INVALID_MESSAGE_STRUCTURE');
  });

  it('should export SETUP error codes', () => {
    expect(ERROR_CODES.SETUP).toBeDefined();
    expect(ERROR_CODES.SETUP.CANCELLED).toBe('SETUP_CANCELLED');
  });
});

describe('Factory functions', () => {
  it('should create WSL2Error with factory', () => {
    const error = createWSL2Error('COMMAND_NOT_FOUND', 'WSL not found');
    expect(error).toBeInstanceOf(WSL2Error);
    expect(error.code).toBe('WSL_COMMAND_NOT_FOUND');
    expect(error.message).toBe('WSL not found');
  });

  it('should create BridgeError with factory', () => {
    const error = createBridgeError('CONNECTION_REFUSED', 'Connection refused');
    expect(error).toBeInstanceOf(BridgeError);
    expect(error.code).toBe('BRIDGE_CONNECTION_REFUSED');
  });

  it('should create ConfigError with factory', () => {
    const error = createConfigError('INVALID_PORT', 'Invalid port');
    expect(error).toBeInstanceOf(ConfigError);
    expect(error.code).toBe('CONFIG_INVALID_PORT');
  });

  it('should create ValidationError with factory', () => {
    const error = createValidationError('VALIDATION_USERNAME', 'Invalid username');
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.code).toBe('VALIDATION_USERNAME');
  });

  it('should create SecurityError with factory', () => {
    const error = createSecurityError('INVALID_MESSAGE_STRUCTURE', 'Invalid message');
    expect(error).toBeInstanceOf(SecurityError);
    expect(error.code).toBe('INVALID_MESSAGE_STRUCTURE');
  });

  it('should create SetupError with factory', () => {
    const error = createSetupError('CANCELLED', 'Setup cancelled');
    expect(error).toBeInstanceOf(SetupError);
    expect(error.code).toBe('SETUP_CANCELLED');
  });

  it('should handle recoverable option in factories', () => {
    const error = createWSL2Error('COMMAND_NOT_FOUND', 'WSL not found', {
      recoverable: true
    });
    expect(error.recoverable).toBe(true);
  });
});

describe('Utility functions', () => {
  describe('isRecoverable', () => {
    it('should return true for recoverable errors', () => {
      const error = new SilmariError('Test', { recoverable: true });
      expect(isRecoverable(error)).toBe(true);
    });

    it('should return false for non-recoverable errors', () => {
      const error = new SilmariError('Test', { recoverable: false });
      expect(isRecoverable(error)).toBe(false);
    });

    it('should return false for errors without recoverable flag', () => {
      const error = new Error('Test');
      expect(isRecoverable(error)).toBe(false);
    });

    it('should handle null/undefined', () => {
      expect(isRecoverable(null)).toBe(false);
      expect(isRecoverable(undefined)).toBe(false);
    });
  });

  describe('sanitizeError', () => {
    it('should sanitize error for logging', () => {
      const error = new SilmariError('Test error', {
        code: 'TEST_CODE',
        recoverable: true
      });
      const sanitized = sanitizeError(error);
      
      expect(sanitized).toHaveProperty('name', 'SilmariError');
      expect(sanitized).toHaveProperty('message', 'Test error');
      expect(sanitized).toHaveProperty('code', 'TEST_CODE');
      expect(sanitized).toHaveProperty('recoverable', true);
    });

    it('should handle null/undefined', () => {
      expect(sanitizeError(null)).toBeNull();
      expect(sanitizeError(undefined)).toBeNull();
    });
  });
});

'use strict';

const { USER_VALIDATION } = require('./constants');
const { ValidationError } = require('./errors');

/**
 * Validate username according to spec requirements
 * @param {string} username - Username to validate
 * @throws {ValidationError} If username is invalid
 * @returns {void}
 */
function validateUsername(username) {
  // Check type
  if (typeof username !== 'string') {
    throw new ValidationError('Username must be a string', {
      code: 'VALIDATION_USERNAME'
    });
  }
  
  // Trim whitespace
  const trimmed = username.trim();
  
  // Check empty
  if (trimmed.length === 0) {
    throw new ValidationError('Username cannot be empty', {
      code: 'VALIDATION_USERNAME'
    });
  }
  
  // Check length (minimum)
  if (trimmed.length < USER_VALIDATION.USERNAME_MIN_LENGTH) {
    throw new ValidationError('Username must be at least 3 characters', {
      code: 'VALIDATION_USERNAME'
    });
  }
  
  // Check length (maximum)
  if (trimmed.length > USER_VALIDATION.USERNAME_MAX_LENGTH) {
    throw new ValidationError('Username must be 3-32 characters long', {
      code: 'VALIDATION_USERNAME'
    });
  }
  
  // Check format
  if (!USER_VALIDATION.USERNAME_REGEX.test(trimmed)) {
    throw new ValidationError(
      'Username can only contain lowercase letters, numbers, hyphens, and underscores. ' +
      'Must start with a letter.',
      { code: 'VALIDATION_USERNAME' }
    );
  }
  
  // Check reserved usernames
  if (USER_VALIDATION.RESERVED_USERNAMES.includes(trimmed)) {
    throw new ValidationError(
      'This username is reserved by the system. Please choose another.',
      { code: 'USER_RESERVED' }
    );
  }
}

/**
 * Validate password according to spec requirements
 * @param {string} password - Password to validate
 * @param {object} options - Validation options
 * @param {boolean} options.warnOnWeakComplexity - Log warning for weak passwords
 * @throws {ValidationError} If password is invalid
 * @returns {void}
 */
function validatePassword(password, options = {}) {
  // Check type
  if (typeof password !== 'string') {
    throw new ValidationError('Password must be a string', {
      code: 'VALIDATION_PASSWORD'
    });
  }
  
  // Check empty
  if (password.length === 0) {
    throw new ValidationError('Password cannot be empty', {
      code: 'VALIDATION_PASSWORD'
    });
  }
  
  // Check minimum length
  if (password.length < USER_VALIDATION.PASSWORD_MIN_LENGTH) {
    throw new ValidationError('Password must be at least 8 characters', {
      code: 'VALIDATION_PASSWORD'
    });
  }
  
  // Check maximum length
  if (password.length > USER_VALIDATION.PASSWORD_MAX_LENGTH) {
    throw new ValidationError('Password must not exceed 128 characters', {
      code: 'VALIDATION_PASSWORD'
    });
  }
  
  // Optional: Check complexity (warning only, not enforced)
  if (options.warnOnWeakComplexity) {
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    
    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      console.warn(
        'Password is weak. Consider using a mix of uppercase, lowercase, ' +
        'numbers, and special characters.'
      );
    }
  }
}

/**
 * Validate user form data (username, password, confirmPassword)
 * @param {object} formData - Form data to validate
 * @param {string} formData.username - Username
 * @param {string} formData.password - Password
 * @param {string} formData.confirmPassword - Password confirmation
 * @returns {object} Validation result { isValid, errors }
 */
function validateUserForm(formData) {
  const errors = {};
  
  // Validate username
  try {
    validateUsername(formData.username);
  } catch (error) {
    if (error instanceof ValidationError) {
      errors.username = error.message;
    } else {
      throw error;
    }
  }
  
  // Validate password
  try {
    validatePassword(formData.password);
  } catch (error) {
    if (error instanceof ValidationError) {
      errors.password = error.message;
    } else {
      throw error;
    }
  }
  
  // Check password confirmation
  if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Check if a string contains dangerous characters
 * @param {string} input - Input to check
 * @returns {boolean} True if contains dangerous characters
 */
function containsDangerousCharacters(input) {
  if (typeof input !== 'string') return false;
  
  // Check for shell metacharacters
  const dangerous = /[;&|`$<>\\(){}[\]!*?]/;
  return dangerous.test(input);
}

/**
 * Check if a path contains path traversal attempts
 * @param {string} path - Path to check
 * @returns {boolean} True if contains path traversal
 */
function containsPathTraversal(path) {
  if (typeof path !== 'string') return false;
  
  // Check for ../ or ..\\ patterns
  return /\.\.[\\/]/.test(path);
}

/**
 * Sanitize input by removing dangerous characters
 * @param {string} input - Input to sanitize
 * @returns {string} Sanitized input
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return '';
  
  // Remove null bytes
  let sanitized = input.replace(/\0/g, '');
  
  // Remove control characters except newline and tab
  // eslint-disable-next-line no-control-regex
  sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '');
  
  return sanitized;
}

/**
 * Validate port number
 * @param {number} port - Port to validate
 * @param {object} options - Validation options
 * @param {number} options.min - Minimum port (default 1024)
 * @param {number} options.max - Maximum port (default 65535)
 * @throws {ValidationError} If port is invalid
 * @returns {void}
 */
function validatePort(port, options = {}) {
  const min = options.min || 1024;
  const max = options.max || 65535;
  
  if (typeof port !== 'number') {
    throw new ValidationError('Port must be a number', {
      code: 'CONFIG_INVALID_PORT'
    });
  }
  
  if (!Number.isInteger(port)) {
    throw new ValidationError('Port must be an integer', {
      code: 'CONFIG_INVALID_PORT'
    });
  }
  
  if (port < min) {
    throw new ValidationError(`Port must be at least ${min}`, {
      code: 'CONFIG_INVALID_PORT'
    });
  }
  
  if (port > max) {
    throw new ValidationError(`Port must not exceed ${max}`, {
      code: 'CONFIG_INVALID_PORT'
    });
  }
}

module.exports = {
  validateUsername,
  validatePassword,
  validateUserForm,
  containsDangerousCharacters,
  containsPathTraversal,
  sanitizeInput,
  validatePort
};

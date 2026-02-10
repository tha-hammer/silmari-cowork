'use strict';

const {
  validateUsername,
  validatePassword,
  validateUserForm,
  containsDangerousCharacters,
  containsPathTraversal,
  sanitizeInput,
  validatePort
} = require('../validators');

const { ValidationError } = require('../errors');

describe('validateUsername', () => {
  it('should accept valid usernames', () => {
    const validUsernames = ['test', 'user123', 'my-user', 'user_name', 'abc'];
    
    validUsernames.forEach(username => {
      expect(() => validateUsername(username)).not.toThrow();
    });
  });

  it('should reject non-string input', () => {
    expect(() => validateUsername(123)).toThrow(ValidationError);
    expect(() => validateUsername(null)).toThrow(ValidationError);
    expect(() => validateUsername(undefined)).toThrow(ValidationError);
  });

  it('should reject empty username', () => {
    expect(() => validateUsername('')).toThrow('Username cannot be empty');
    expect(() => validateUsername('   ')).toThrow('Username cannot be empty');
  });

  it('should reject username shorter than 3 characters', () => {
    expect(() => validateUsername('ab')).toThrow('Username must be at least 3 characters');
    expect(() => validateUsername('a')).toThrow('Username must be at least 3 characters');
  });

  it('should reject username longer than 32 characters', () => {
    const longUsername = 'a'.repeat(33);
    expect(() => validateUsername(longUsername)).toThrow('Username must be 3-32 characters long');
  });

  it('should reject username starting with number', () => {
    expect(() => validateUsername('123user')).toThrow(/lowercase letters/);
  });

  it('should reject username with uppercase letters', () => {
    expect(() => validateUsername('User')).toThrow(/lowercase letters/);
    expect(() => validateUsername('TEST')).toThrow(/lowercase letters/);
  });

  it('should reject username with special characters', () => {
    expect(() => validateUsername('user@domain')).toThrow(/lowercase letters/);
    expect(() => validateUsername('user.name')).toThrow(/lowercase letters/);
    expect(() => validateUsername('user name')).toThrow(/lowercase letters/);
  });

  it('should reject reserved usernames', () => {
    const reserved = ['root', 'admin', 'sudo', 'daemon', 'bin'];
    
    reserved.forEach(username => {
      expect(() => validateUsername(username)).toThrow('reserved by the system');
    });
  });

  it('should trim whitespace', () => {
    expect(() => validateUsername('  test  ')).not.toThrow();
  });
});

describe('validatePassword', () => {
  it('should accept valid passwords', () => {
    const validPasswords = [
      'password',
      '12345678',
      'Pass123!',
      'a'.repeat(128)
    ];
    
    validPasswords.forEach(password => {
      expect(() => validatePassword(password)).not.toThrow();
    });
  });

  it('should reject non-string input', () => {
    expect(() => validatePassword(123)).toThrow(ValidationError);
    expect(() => validatePassword(null)).toThrow(ValidationError);
    expect(() => validatePassword(undefined)).toThrow(ValidationError);
  });

  it('should reject empty password', () => {
    expect(() => validatePassword('')).toThrow('Password cannot be empty');
  });

  it('should reject password shorter than 8 characters', () => {
    expect(() => validatePassword('1234567')).toThrow('Password must be at least 8 characters');
    expect(() => validatePassword('abc')).toThrow('Password must be at least 8 characters');
  });

  it('should reject password longer than 128 characters', () => {
    const longPassword = 'a'.repeat(129);
    expect(() => validatePassword(longPassword)).toThrow('Password must not exceed 128 characters');
  });

  it('should warn about weak passwords when option enabled', () => {
    const consoleWarn = jest.spyOn(console, 'warn').mockImplementation();
    
    validatePassword('password', { warnOnWeakComplexity: true });
    expect(consoleWarn).toHaveBeenCalled();
    
    consoleWarn.mockRestore();
  });

  it('should not warn about strong passwords', () => {
    const consoleWarn = jest.spyOn(console, 'warn').mockImplementation();
    
    validatePassword('Pass123!@#', { warnOnWeakComplexity: true });
    expect(consoleWarn).not.toHaveBeenCalled();
    
    consoleWarn.mockRestore();
  });
});

describe('validateUserForm', () => {
  it('should validate correct form data', () => {
    const formData = {
      username: 'testuser',
      password: 'Password123',
      confirmPassword: 'Password123'
    };
    
    const result = validateUserForm(formData);
    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('should detect invalid username', () => {
    const formData = {
      username: 'ab',
      password: 'Password123',
      confirmPassword: 'Password123'
    };
    
    const result = validateUserForm(formData);
    expect(result.isValid).toBe(false);
    expect(result.errors.username).toBeDefined();
  });

  it('should detect invalid password', () => {
    const formData = {
      username: 'testuser',
      password: '123',
      confirmPassword: '123'
    };
    
    const result = validateUserForm(formData);
    expect(result.isValid).toBe(false);
    expect(result.errors.password).toBeDefined();
  });

  it('should detect password mismatch', () => {
    const formData = {
      username: 'testuser',
      password: 'Password123',
      confirmPassword: 'DifferentPassword'
    };
    
    const result = validateUserForm(formData);
    expect(result.isValid).toBe(false);
    expect(result.errors.confirmPassword).toBe('Passwords do not match');
  });

  it('should detect multiple errors', () => {
    const formData = {
      username: 'ab',
      password: '123',
      confirmPassword: '456'
    };
    
    const result = validateUserForm(formData);
    expect(result.isValid).toBe(false);
    expect(result.errors.username).toBeDefined();
    expect(result.errors.password).toBeDefined();
    expect(result.errors.confirmPassword).toBeDefined();
  });
});

describe('containsDangerousCharacters', () => {
  it('should detect shell metacharacters', () => {
    const dangerous = [';', '|', '&', '`', '$', '<', '>', '\\', '(', ')', '{', '}', '[', ']', '!', '*', '?'];
    
    dangerous.forEach(char => {
      expect(containsDangerousCharacters(`test${char}`)).toBe(true);
    });
  });

  it('should return false for safe strings', () => {
    expect(containsDangerousCharacters('testuser')).toBe(false);
    expect(containsDangerousCharacters('test-user_123')).toBe(false);
  });

  it('should handle non-string input', () => {
    expect(containsDangerousCharacters(null)).toBe(false);
    expect(containsDangerousCharacters(123)).toBe(false);
  });
});

describe('containsPathTraversal', () => {
  it('should detect path traversal attempts', () => {
    expect(containsPathTraversal('../etc/passwd')).toBe(true);
    expect(containsPathTraversal('..\\windows\\system32')).toBe(true);
    expect(containsPathTraversal('/home/../root')).toBe(true);
  });

  it('should return false for safe paths', () => {
    expect(containsPathTraversal('/home/user/file.txt')).toBe(false);
    expect(containsPathTraversal('relative/path/file.txt')).toBe(false);
  });

  it('should handle non-string input', () => {
    expect(containsPathTraversal(null)).toBe(false);
    expect(containsPathTraversal(123)).toBe(false);
  });
});

describe('sanitizeInput', () => {
  it('should remove null bytes', () => {
    expect(sanitizeInput('test\0data')).toBe('testdata');
  });

  it('should remove control characters', () => {
    expect(sanitizeInput('test\x01\x02data')).toBe('testdata');
  });

  it('should preserve newlines and tabs', () => {
    expect(sanitizeInput('test\ndata')).toBe('test\ndata');
    expect(sanitizeInput('test\tdata')).toBe('test\tdata');
  });

  it('should handle non-string input', () => {
    expect(sanitizeInput(null)).toBe('');
    expect(sanitizeInput(123)).toBe('');
  });
});

describe('validatePort', () => {
  it('should accept valid ports', () => {
    expect(() => validatePort(1024)).not.toThrow();
    expect(() => validatePort(8080)).not.toThrow();
    expect(() => validatePort(65535)).not.toThrow();
  });

  it('should reject non-number input', () => {
    expect(() => validatePort('8080')).toThrow('Port must be a number');
    expect(() => validatePort(null)).toThrow('Port must be a number');
  });

  it('should reject non-integer port', () => {
    expect(() => validatePort(8080.5)).toThrow('Port must be an integer');
  });

  it('should reject port below minimum', () => {
    expect(() => validatePort(1023)).toThrow('Port must be at least 1024');
    expect(() => validatePort(0)).toThrow('Port must be at least 1024');
  });

  it('should reject port above maximum', () => {
    expect(() => validatePort(65536)).toThrow('Port must not exceed 65535');
    expect(() => validatePort(99999)).toThrow('Port must not exceed 65535');
  });

  it('should accept custom min/max', () => {
    expect(() => validatePort(80, { min: 1, max: 1024 })).not.toThrow();
    expect(() => validatePort(80, { min: 100 })).toThrow('Port must be at least 100');
  });
});

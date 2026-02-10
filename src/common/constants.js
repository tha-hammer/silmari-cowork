'use strict';

// Network / Bridge
const BRIDGE = {
  DEFAULT_PORT: 8765,
  DEFAULT_HOST: '127.0.0.1',
  TEST_PORT: 8766
};

// Timeouts (milliseconds)
const TIMEOUTS = {
  COMMAND: 30000,              // Command response timeout
  HEALTH_CHECK_INTERVAL: 30000, // Bridge health check interval
  PING: 5000,                  // Ping response timeout
  SERVER_READY_WAIT: 2000,     // Wait for server startup
  SHUTDOWN_WAIT: 2000,         // Graceful shutdown wait
  RECONNECT_DELAY: 2000,       // Base reconnect delay
  WSL_HEALTH_CHECK: 5000,      // WSL health check timeout
  E2E_TEST: 60000,             // E2E test timeout
  INTEGRATION_TEST: 60000,     // Integration test timeout
  MESSAGE_BATCH_INTERVAL: 100  // Message batching interval
};

// Reconnection Settings
const RECONNECT = {
  MAX_ATTEMPTS: 5,             // Max reconnection attempts
  RETRY_MAX_ATTEMPTS: 3,       // Max command retries
  RETRY_BASE_DELAY: 1000       // Base delay for exponential backoff
};

// Port Constraints
const PORT = {
  MIN: 1024,
  MAX: 65535
};

// Window Dimensions
const WINDOW = {
  DEFAULT_WIDTH: 1200,
  DEFAULT_HEIGHT: 800,
  MIN_WIDTH: 800,
  MIN_HEIGHT: 600
};

// WSL2 Configuration
const WSL = {
  DEFAULT_DISTRO: 'Ubuntu',
  MEMORY_LIMIT: '4GB',
  PROCESSORS: 2,
  CONFIG_PATH: '/etc/wsl.conf',
  WSLCONFIG_PATH: '%USERPROFILE%\\.wslconfig'
};

// Paths
const PATHS = {
  CONFIG_STORAGE: '%APPDATA%\\silmari-coworker\\config.json',
  CLAUDE_WORKSPACE: '~/claude-workspace',
  BOOTSTRAP_SCRIPT: 'scripts/setup-wsl-environment.sh'
};

// UI Preferences
const PREFERENCES = {
  FONT_SIZE_MIN: 10,
  FONT_SIZE_MAX: 24,
  FONT_SIZE_DEFAULT: 14,
  MAX_HISTORY_SIZE_MIN: 100,
  MAX_HISTORY_SIZE_MAX: 10000,
  MAX_HISTORY_SIZE_DEFAULT: 1000
};

// Theme Values
const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
  VALUES: ['light', 'dark', 'system']
};

// Message Types (WebSocket Protocol)
const MESSAGE_TYPE = {
  // Client → Server
  COMMAND: 'command',
  PING: 'ping',
  
  // Server → Client
  READY: 'ready',
  RESPONSE: 'response',
  EVENT: 'event',
  ERROR: 'error',
  PONG: 'pong',
  BATCH: 'batch'
};

// Valid Message Types (for validation)
const VALID_MESSAGE_TYPES = ['command', 'response', 'event'];

// Response Status
const RESPONSE_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error'
};

// Connection Status
const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting'
};

// System Check Status
const CHECK_STATUS = {
  COMPLETE: 'complete',
  CHECKING: 'checking',
  PENDING: 'pending',
  FAILED: 'failed'
};

// User Validation
const USER_VALIDATION = {
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 32,
  USERNAME_REGEX: /^[a-z][a-z0-9_-]*$/,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
  RESERVED_USERNAMES: [
    'root', 'daemon', 'bin', 'sys', 'sync', 'games', 'man', 'lp', 
    'mail', 'news', 'uucp', 'proxy', 'www-data', 'backup', 'list', 
    'irc', 'gnats', 'nobody', 'systemd-network', 'systemd-resolve', 
    'syslog', 'messagebus', 'admin', 'sudo'
  ]
};

// File Permissions (Unix octal mode)
const FILE_PERMISSIONS = {
  WORKSPACE: 0o700,      // rwx------
  CONFIG_FILE: 0o600,    // rw-------
  SUDOERS_FILE: 0o440    // r--r-----
};

// WebSocket Close Codes
const WS_CLOSE_CODE = {
  UNAUTHORIZED: 1008
};

// Security Event Types
const SECURITY_EVENT = {
  AUTH_FAILURE: 'AUTH_FAILURE',
  INVALID_INPUT: 'INVALID_INPUT',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
  SECURITY_UPDATE: 'SECURITY_UPDATE'
};

// User Creation Steps
const USER_CREATION_STEPS = [
  { id: 'validate', label: 'Validating input' },
  { id: 'create', label: 'Creating user' },
  { id: 'configure', label: 'Configuring user' },
  { id: 'finalize', label: 'Finalizing setup' }
];

// Credential Store (keytar)
const CREDENTIAL_STORE = {
  SERVICE: 'silmari-coworker',
  ACCOUNT: 'config-encryption'
};

// Build / App Info
const APP = {
  ID: 'com.silmari.coworker',
  PRODUCT_NAME: 'Silmari-Coworker'
};

// Environment Variables
const ENV = {
  WSL_DISTRIBUTION: 'WSL_DISTRIBUTION',
  WSL_BRIDGE_PORT: 'WSL_BRIDGE_PORT',
  ELECTRON_DEBUG: 'ELECTRON_DEBUG'
};

// Error Codes (from various modules)
const ERROR_CODE = {
  // Connection errors
  ECONNREFUSED: 'ECONNREFUSED',
  ETIMEDOUT: 'ETIMEDOUT',
  
  // User management
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  USER_EXISTS: 'USER_EXISTS',
  USER_CREATION_FAILED: 'USER_CREATION_FAILED'
};

module.exports = {
  BRIDGE,
  TIMEOUTS,
  RECONNECT,
  PORT,
  WINDOW,
  WSL,
  PATHS,
  PREFERENCES,
  THEME,
  MESSAGE_TYPE,
  VALID_MESSAGE_TYPES,
  RESPONSE_STATUS,
  CONNECTION_STATUS,
  CHECK_STATUS,
  USER_VALIDATION,
  FILE_PERMISSIONS,
  WS_CLOSE_CODE,
  SECURITY_EVENT,
  USER_CREATION_STEPS,
  CREDENTIAL_STORE,
  APP,
  ENV,
  ERROR_CODE
};

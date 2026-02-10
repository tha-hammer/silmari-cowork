'use strict';

/**
 * Bridge Event Names
 * These are the event names used in EVENT messages
 */
const BRIDGE_EVENTS = {
  // Progress updates
  PROGRESS_UPDATE: 'progress_update',
  
  // Communication events
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  RESPONSE: 'response',
  
  // Connection events
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  RECONNECTING: 'reconnecting',
  
  // Status updates
  STATUS_CHANGE: 'status_change'
};

/**
 * WSL Events
 * Events emitted by WSL manager
 */
const WSL_EVENTS = {
  // Installation progress
  INSTALL_PROGRESS: 'install-progress',
  REBOOT_REQUIRED: 'reboot-required',
  DISTRO_INSTALLED: 'distro-installed',
  
  // Bootstrap progress
  BOOTSTRAP_PROGRESS: 'bootstrap-progress',
  BOOTSTRAP_COMPLETE: 'bootstrap-complete',
  
  // Lifecycle
  DISTRIBUTION_STOPPED: 'distribution-stopped',
  DISTRIBUTION_STARTED: 'distribution-started',
  
  // Health and recovery
  HEALTH_CHECK_FAILED: 'health-check-failed',
  RECOVERY_STARTED: 'recovery-started',
  RECOVERY_COMPLETE: 'recovery-complete',
  RECOVERY_FAILED: 'recovery-failed'
};

/**
 * Setup Events
 * Events emitted during first-run setup
 */
const SETUP_EVENTS = {
  SETUP_STARTED: 'setup-started',
  SETUP_STEP_COMPLETE: 'setup-step-complete',
  SETUP_COMPLETE: 'setup-complete',
  SETUP_CANCELLED: 'setup-cancelled',
  SETUP_ERROR: 'setup-error'
};

/**
 * Configuration Events
 * Events emitted when configuration changes
 */
const CONFIG_EVENTS = {
  PREFERENCE_CHANGED: 'config:preferenceChanged',
  CONFIG_RESET: 'config:reset',
  CONFIG_SAVED: 'config:saved'
};

/**
 * Application Lifecycle Events
 * Events for app-wide state changes
 */
const APP_EVENTS = {
  READY: 'ready',
  BEFORE_QUIT: 'before-quit',
  WILL_QUIT: 'will-quit',
  WINDOW_CLOSE: 'window-close',
  FATAL_ERROR: 'fatal-error'
};

/**
 * User Management Events
 */
const USER_EVENTS = {
  USER_CREATED: 'user-created',
  USER_DELETED: 'user-deleted',
  PASSWORD_CHANGED: 'password-changed',
  CREDENTIALS_SET: 'credentials-set'
};

/**
 * IPC Channel Names
 * For main <-> renderer communication
 */
const IPC_CHANNELS = {
  // Setup channels
  SETUP_CHECK_SYSTEM: 'setup:checkSystem',
  SETUP_INSTALL_WSL2: 'setup:installWSL2',
  SETUP_INSTALL_UBUNTU: 'setup:installUbuntu',
  SETUP_CREATE_USER: 'setup:createUser',
  SETUP_BOOTSTRAP: 'setup:bootstrap',
  SETUP_COMPLETE: 'setup-complete',
  
  // Claude channels
  CLAUDE_EXECUTE: 'claude:execute',
  CLAUDE_STATUS: 'claude:status',
  CLAUDE_PING: 'claude:ping',
  
  // Config channels
  CONFIG_GET: 'config:get',
  CONFIG_SET: 'config:set',
  CONFIG_GET_PREFERENCES: 'config:getPreferences',
  CONFIG_SET_PREFERENCE: 'config:setPreference',
  
  // Window channels
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close'
};

/**
 * Event payload shapes (for documentation)
 */
const EVENT_PAYLOADS = {
  progress_update: {
    progress: 'number (0-100)',
    message: 'string'
  },
  
  'install-progress': {
    step: 'string',
    progress: 'number (0-100)',
    message: 'string'
  },
  
  'bootstrap-progress': {
    step: 'string',
    progress: 'number (0-100)',
    output: 'string'
  },
  
  'status_change': {
    status: 'string (connected|disconnected|connecting)',
    timestamp: 'number'
  }
};

module.exports = {
  BRIDGE_EVENTS,
  WSL_EVENTS,
  SETUP_EVENTS,
  CONFIG_EVENTS,
  APP_EVENTS,
  USER_EVENTS,
  IPC_CHANNELS,
  EVENT_PAYLOADS
};

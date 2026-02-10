'use strict';

const {
  BRIDGE_EVENTS,
  WSL_EVENTS,
  SETUP_EVENTS,
  CONFIG_EVENTS,
  APP_EVENTS,
  USER_EVENTS,
  IPC_CHANNELS,
  EVENT_PAYLOADS
} = require('../events');

describe('Event constants', () => {
  it('should export BRIDGE_EVENTS', () => {
    expect(BRIDGE_EVENTS).toBeDefined();
    expect(BRIDGE_EVENTS.PROGRESS_UPDATE).toBe('progress_update');
    expect(BRIDGE_EVENTS.CONNECTED).toBe('connected');
    expect(BRIDGE_EVENTS.DISCONNECTED).toBe('disconnected');
  });

  it('should export WSL_EVENTS', () => {
    expect(WSL_EVENTS).toBeDefined();
    expect(WSL_EVENTS.INSTALL_PROGRESS).toBe('install-progress');
    expect(WSL_EVENTS.BOOTSTRAP_PROGRESS).toBe('bootstrap-progress');
    expect(WSL_EVENTS.BOOTSTRAP_COMPLETE).toBe('bootstrap-complete');
  });

  it('should export SETUP_EVENTS', () => {
    expect(SETUP_EVENTS).toBeDefined();
    expect(SETUP_EVENTS.SETUP_STARTED).toBe('setup-started');
    expect(SETUP_EVENTS.SETUP_COMPLETE).toBe('setup-complete');
    expect(SETUP_EVENTS.SETUP_CANCELLED).toBe('setup-cancelled');
  });

  it('should export CONFIG_EVENTS', () => {
    expect(CONFIG_EVENTS).toBeDefined();
    expect(CONFIG_EVENTS.PREFERENCE_CHANGED).toBe('config:preferenceChanged');
    expect(CONFIG_EVENTS.CONFIG_RESET).toBe('config:reset');
  });

  it('should export APP_EVENTS', () => {
    expect(APP_EVENTS).toBeDefined();
    expect(APP_EVENTS.READY).toBe('ready');
    expect(APP_EVENTS.BEFORE_QUIT).toBe('before-quit');
    expect(APP_EVENTS.FATAL_ERROR).toBe('fatal-error');
  });

  it('should export USER_EVENTS', () => {
    expect(USER_EVENTS).toBeDefined();
    expect(USER_EVENTS.USER_CREATED).toBe('user-created');
    expect(USER_EVENTS.USER_DELETED).toBe('user-deleted');
  });

  it('should export IPC_CHANNELS', () => {
    expect(IPC_CHANNELS).toBeDefined();
    expect(IPC_CHANNELS.SETUP_CHECK_SYSTEM).toBe('setup:checkSystem');
    expect(IPC_CHANNELS.SETUP_INSTALL_UBUNTU).toBe('setup:installUbuntu');
    expect(IPC_CHANNELS.SETUP_COMPLETE).toBe('setup-complete');
    expect(IPC_CHANNELS.CLAUDE_EXECUTE).toBe('claude:execute');
    expect(IPC_CHANNELS.CONFIG_GET).toBe('config:get');
  });

  it('should export EVENT_PAYLOADS documentation', () => {
    expect(EVENT_PAYLOADS).toBeDefined();
    expect(EVENT_PAYLOADS.progress_update).toBeDefined();
    expect(EVENT_PAYLOADS['install-progress']).toBeDefined();
  });
});

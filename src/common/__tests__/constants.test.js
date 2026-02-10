'use strict';

const constants = require('../constants');

describe('constants', () => {
  it('should export BRIDGE constants', () => {
    expect(constants.BRIDGE).toBeDefined();
    expect(constants.BRIDGE.DEFAULT_PORT).toBe(8765);
    expect(constants.BRIDGE.DEFAULT_HOST).toBe('127.0.0.1');
  });

  it('should export TIMEOUTS constants', () => {
    expect(constants.TIMEOUTS).toBeDefined();
    expect(constants.TIMEOUTS.COMMAND).toBe(30000);
    expect(constants.TIMEOUTS.PING).toBe(5000);
  });

  it('should export PORT range constants', () => {
    expect(constants.PORT).toBeDefined();
    expect(constants.PORT.MIN).toBe(1024);
    expect(constants.PORT.MAX).toBe(65535);
  });

  it('should export WINDOW constants', () => {
    expect(constants.WINDOW).toBeDefined();
    expect(constants.WINDOW.DEFAULT_WIDTH).toBe(1200);
    expect(constants.WINDOW.DEFAULT_HEIGHT).toBe(800);
  });

  it('should export MESSAGE_TYPE constants', () => {
    expect(constants.MESSAGE_TYPE).toBeDefined();
    expect(constants.MESSAGE_TYPE.COMMAND).toBe('command');
    expect(constants.MESSAGE_TYPE.RESPONSE).toBe('response');
    expect(constants.MESSAGE_TYPE.EVENT).toBe('event');
    expect(constants.MESSAGE_TYPE.ERROR).toBe('error');
    expect(constants.MESSAGE_TYPE.PING).toBe('ping');
    expect(constants.MESSAGE_TYPE.PONG).toBe('pong');
    expect(constants.MESSAGE_TYPE.READY).toBe('ready');
  });

  it('should export USER_VALIDATION constants', () => {
    expect(constants.USER_VALIDATION).toBeDefined();
    expect(constants.USER_VALIDATION.USERNAME_MIN_LENGTH).toBe(3);
    expect(constants.USER_VALIDATION.USERNAME_MAX_LENGTH).toBe(32);
    expect(constants.USER_VALIDATION.PASSWORD_MIN_LENGTH).toBe(8);
    expect(constants.USER_VALIDATION.PASSWORD_MAX_LENGTH).toBe(128);
    expect(constants.USER_VALIDATION.USERNAME_REGEX).toBeInstanceOf(RegExp);
    expect(constants.USER_VALIDATION.RESERVED_USERNAMES).toBeInstanceOf(Array);
    expect(constants.USER_VALIDATION.RESERVED_USERNAMES).toContain('root');
  });

  it('should export THEME constants', () => {
    expect(constants.THEME).toBeDefined();
    expect(constants.THEME.VALUES).toEqual(['light', 'dark', 'system']);
  });

  it('should export WSL constants', () => {
    expect(constants.WSL).toBeDefined();
    expect(constants.WSL.DEFAULT_DISTRO).toBe('Ubuntu');
  });

  it('should export RESPONSE_STATUS constants', () => {
    expect(constants.RESPONSE_STATUS).toBeDefined();
    expect(constants.RESPONSE_STATUS.SUCCESS).toBe('success');
    expect(constants.RESPONSE_STATUS.ERROR).toBe('error');
  });
});

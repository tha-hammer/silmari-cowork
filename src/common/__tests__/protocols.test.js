'use strict';

const {
  buildCommand,
  buildPing,
  buildReady,
  buildSuccessResponse,
  buildErrorResponse,
  buildEvent,
  buildError,
  buildPong,
  buildBatch,
  validateMessage,
  isCommand,
  isResponse,
  isEvent,
  isSuccessResponse,
  isErrorResponse
} = require('../protocols');

const { MESSAGE_TYPE, RESPONSE_STATUS } = require('../constants');

describe('Message builders', () => {
  describe('buildCommand', () => {
    it('should build command message', () => {
      const msg = buildCommand(123, 'execute_task', { task: 'test' });
      
      expect(msg.type).toBe(MESSAGE_TYPE.COMMAND);
      expect(msg.payload.id).toBe(123);
      expect(msg.payload.command).toBe('execute_task');
      expect(msg.payload.args).toEqual({ task: 'test' });
    });

    it('should handle empty args', () => {
      const msg = buildCommand(1, 'test');
      expect(msg.payload.args).toEqual({});
    });
  });

  describe('buildPing', () => {
    it('should build ping message', () => {
      const msg = buildPing();
      
      expect(msg.type).toBe(MESSAGE_TYPE.PING);
      expect(msg.payload).toEqual({});
    });
  });

  describe('buildReady', () => {
    it('should build ready message with default status', () => {
      const msg = buildReady();
      
      expect(msg.type).toBe(MESSAGE_TYPE.READY);
      expect(msg.payload.status).toBe('connected');
    });

    it('should accept custom status', () => {
      const msg = buildReady('initializing');
      expect(msg.payload.status).toBe('initializing');
    });
  });

  describe('buildSuccessResponse', () => {
    it('should build success response', () => {
      const msg = buildSuccessResponse(123, { data: 'result' });
      
      expect(msg.type).toBe(MESSAGE_TYPE.RESPONSE);
      expect(msg.payload.id).toBe(123);
      expect(msg.payload.status).toBe(RESPONSE_STATUS.SUCCESS);
      expect(msg.payload.result).toEqual({ data: 'result' });
    });
  });

  describe('buildErrorResponse', () => {
    it('should build error response', () => {
      const msg = buildErrorResponse(123, 'Something went wrong');
      
      expect(msg.type).toBe(MESSAGE_TYPE.RESPONSE);
      expect(msg.payload.id).toBe(123);
      expect(msg.payload.status).toBe(RESPONSE_STATUS.ERROR);
      expect(msg.payload.error).toBe('Something went wrong');
    });
  });

  describe('buildEvent', () => {
    it('should build event message', () => {
      const msg = buildEvent('progress_update', { progress: 50 });
      
      expect(msg.type).toBe(MESSAGE_TYPE.EVENT);
      expect(msg.payload.event).toBe('progress_update');
      expect(msg.payload.data).toEqual({ progress: 50 });
    });

    it('should handle empty data', () => {
      const msg = buildEvent('test_event');
      expect(msg.payload.data).toEqual({});
    });
  });

  describe('buildError', () => {
    it('should build error message', () => {
      const msg = buildError('Fatal error');
      
      expect(msg.type).toBe(MESSAGE_TYPE.ERROR);
      expect(msg.payload.error).toBe('Fatal error');
    });
  });

  describe('buildPong', () => {
    it('should build pong message', () => {
      const msg = buildPong();
      
      expect(msg.type).toBe(MESSAGE_TYPE.PONG);
      expect(msg.payload).toEqual({});
    });
  });

  describe('buildBatch', () => {
    it('should build batch message', () => {
      const messages = [
        buildEvent('event1'),
        buildEvent('event2')
      ];
      const msg = buildBatch(messages);
      
      expect(msg.type).toBe(MESSAGE_TYPE.BATCH);
      expect(msg.payload.messages).toEqual(messages);
    });
  });
});

describe('validateMessage', () => {
  it('should validate command message', () => {
    const msg = buildCommand(1, 'test', {});
    expect(() => validateMessage(msg)).not.toThrow();
  });

  it('should validate response message', () => {
    const msg = buildSuccessResponse(1, {});
    expect(() => validateMessage(msg)).not.toThrow();
  });

  it('should validate event message', () => {
    const msg = buildEvent('test', {});
    expect(() => validateMessage(msg)).not.toThrow();
  });

  it('should validate error message', () => {
    const msg = buildError('error');
    expect(() => validateMessage(msg)).not.toThrow();
  });

  it('should reject non-object message', () => {
    expect(() => validateMessage('not an object')).toThrow('Message must be an object');
    expect(() => validateMessage(null)).toThrow('Message must be an object');
  });

  it('should reject message without type', () => {
    expect(() => validateMessage({ payload: {} })).toThrow('Message must have a type field');
  });

  it('should reject message with invalid type', () => {
    expect(() => validateMessage({
      type: 'invalid',
      payload: {}
    })).toThrow('Invalid message type: invalid');
  });

  it('should reject message without payload', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.COMMAND
    })).toThrow('Message must have a payload field');
  });

  it('should reject command without id', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.COMMAND,
      payload: { command: 'test' }
    })).toThrow('Command message must have numeric id');
  });

  it('should reject command without command field', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.COMMAND,
      payload: { id: 1 }
    })).toThrow('Command message must have command field');
  });

  it('should reject response without id', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.RESPONSE,
      payload: { status: 'success' }
    })).toThrow('Response message must have numeric id');
  });

  it('should reject response with invalid status', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.RESPONSE,
      payload: { id: 1, status: 'invalid' }
    })).toThrow('Response message must have valid status');
  });

  it('should reject event without event field', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.EVENT,
      payload: { data: {} }
    })).toThrow('Event message must have event field');
  });

  it('should reject error without error field', () => {
    expect(() => validateMessage({
      type: MESSAGE_TYPE.ERROR,
      payload: {}
    })).toThrow('Error message must have error field');
  });
});

describe('Type checkers', () => {
  describe('isCommand', () => {
    it('should return true for command messages', () => {
      const msg = buildCommand(1, 'test');
      expect(isCommand(msg)).toBe(true);
    });

    it('should return false for non-command messages', () => {
      expect(isCommand(buildEvent('test'))).toBe(false);
      expect(isCommand(null)).toBe(false);
    });
  });

  describe('isResponse', () => {
    it('should return true for response messages', () => {
      const msg = buildSuccessResponse(1, {});
      expect(isResponse(msg)).toBe(true);
    });

    it('should return false for non-response messages', () => {
      expect(isResponse(buildCommand(1, 'test'))).toBe(false);
      expect(isResponse(null)).toBe(false);
    });
  });

  describe('isEvent', () => {
    it('should return true for event messages', () => {
      const msg = buildEvent('test');
      expect(isEvent(msg)).toBe(true);
    });

    it('should return false for non-event messages', () => {
      expect(isEvent(buildCommand(1, 'test'))).toBe(false);
      expect(isEvent(null)).toBe(false);
    });
  });

  describe('isSuccessResponse', () => {
    it('should return true for success responses', () => {
      const msg = buildSuccessResponse(1, {});
      expect(isSuccessResponse(msg)).toBe(true);
    });

    it('should return false for error responses', () => {
      const msg = buildErrorResponse(1, 'error');
      expect(isSuccessResponse(msg)).toBe(false);
    });

    it('should return false for non-response messages', () => {
      expect(isSuccessResponse(buildCommand(1, 'test'))).toBe(false);
      expect(isSuccessResponse(null)).toBe(false);
    });
  });

  describe('isErrorResponse', () => {
    it('should return true for error responses', () => {
      const msg = buildErrorResponse(1, 'error');
      expect(isErrorResponse(msg)).toBe(true);
    });

    it('should return false for success responses', () => {
      const msg = buildSuccessResponse(1, {});
      expect(isErrorResponse(msg)).toBe(false);
    });

    it('should return false for non-response messages', () => {
      expect(isErrorResponse(buildCommand(1, 'test'))).toBe(false);
      expect(isErrorResponse(null)).toBe(false);
    });
  });
});

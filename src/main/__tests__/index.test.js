'use strict';

describe('main process bootstrap', () => {
  it('has required electron and path modules', () => {
    expect(require('electron')).toBeDefined();
    expect(require('path')).toBeDefined();
  });
});

'use strict';

/**
 * Renders a button. No node leakage; safe for renderer.
 * @param {object} opts - { label, className, onClick, disabled }
 * @returns {HTMLButtonElement}
 */
function Button(opts) {
  const { label, className = '', onClick, disabled = false } = opts || {};
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label || '';
  if (disabled) el.disabled = true;
  if (typeof onClick === 'function') {
    el.addEventListener('click', onClick);
  }
  return el;
}

export { Button };

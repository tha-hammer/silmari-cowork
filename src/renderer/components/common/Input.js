'use strict';

/**
 * Form field (label + input + optional hint/error). No node leakage.
 * @param {object} opts - { label, type, value, placeholder, hint, error, onChange }
 * @returns {HTMLDivElement}
 */
function Input(opts) {
  const {
    label = '',
    type = 'text',
    value = '',
    placeholder = '',
    hint = '',
    error = '',
    onChange
  } = opts || {};

  const wrap = document.createElement('div');
  wrap.className = 'form-field';

  const labelEl = document.createElement('label');
  labelEl.textContent = label;
  wrap.appendChild(labelEl);

  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  input.placeholder = placeholder;
  if (typeof onChange === 'function') {
    input.addEventListener('input', (e) => onChange(e.target.value));
    input.addEventListener('change', (e) => onChange(e.target.value));
  }
  wrap.appendChild(input);

  if (hint) {
    const hintEl = document.createElement('div');
    hintEl.className = 'hint';
    hintEl.textContent = hint;
    wrap.appendChild(hintEl);
  }
  if (error) {
    const errEl = document.createElement('div');
    errEl.className = 'error';
    errEl.textContent = error;
    wrap.appendChild(errEl);
  }

  return wrap;
}

export { Input };

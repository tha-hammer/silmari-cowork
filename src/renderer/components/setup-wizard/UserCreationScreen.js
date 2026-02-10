'use strict';

import { Button } from '../common/Button.js';
import { Input } from '../common/Input.js';

function validateUsername(value) {
  if (!value || value.length < 3) return 'Username must be at least 3 characters';
  if (!/^[a-z][a-z0-9_-]*$/.test(value)) {
    return 'Username must start with a letter and contain only lowercase letters, numbers, hyphens, and underscores';
  }
  if (value.length > 32) return 'Username must be at most 32 characters';
  return null;
}

function validatePassword(value) {
  if (!value || value.length < 8) return 'Password must be at least 8 characters';
  return null;
}

/**
 * User creation screen: username, password, confirm; createUser via systemAPI. Per specs/user-interface.md.
 * @param {object} opts - { onNext, onError }
 * @returns {HTMLDivElement}
 */
function UserCreationScreen(opts) {
  const { onNext, onError } = opts || {};
  const el = document.createElement('div');
  el.className = 'setup-screen user-creation-screen';

  const h2 = document.createElement('h2');
  h2.textContent = 'Create Your User Account';
  el.appendChild(h2);

  const form = document.createElement('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = form.querySelector('[data-field="username"]')?.querySelector('input')?.value?.trim() || '';
    const password = form.querySelector('[data-field="password"]')?.querySelector('input')?.value || '';
    const confirm = form.querySelector('[data-field="confirmPassword"]')?.querySelector('input')?.value || '';

    const usernameError = validateUsername(username);
    const passwordError = validatePassword(password);
    const confirmError = password !== confirm ? 'Passwords do not match' : null;

    form.querySelectorAll('.error').forEach((node) => node.remove());
    const fields = form.querySelectorAll('[data-field]');
    fields.forEach((f) => {
      const errEl = f.querySelector('.error');
      if (errEl) errEl.remove();
    });
    const addError = (field, msg) => {
      const wrap = form.querySelector(`[data-field="${field}"]`);
      if (!wrap || !msg) return;
      const div = document.createElement('div');
      div.className = 'error';
      div.textContent = msg;
      wrap.appendChild(div);
    };
    addError('username', usernameError);
    addError('password', passwordError);
    addError('confirmPassword', confirmError);
    if (usernameError || passwordError || confirmError) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await window.systemAPI.createUser(username, password);
      if (typeof onNext === 'function') onNext();
    } catch (err) {
      addError('username', err && err.message ? err.message : 'Failed to create user');
      if (typeof onError === 'function') onError(err);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  const userWrap = document.createElement('div');
  userWrap.setAttribute('data-field', 'username');
  userWrap.appendChild(Input({
    label: 'Username',
    type: 'text',
    placeholder: 'username',
    hint: '3-32 characters, lowercase only'
  }));
  form.appendChild(userWrap);

  const passWrap = document.createElement('div');
  passWrap.setAttribute('data-field', 'password');
  passWrap.appendChild(Input({
    label: 'Password',
    type: 'password',
    placeholder: '',
    hint: 'Minimum 8 characters'
  }));
  form.appendChild(passWrap);

  const confirmWrap = document.createElement('div');
  confirmWrap.setAttribute('data-field', 'confirmPassword');
  confirmWrap.appendChild(Input({
    label: 'Confirm Password',
    type: 'password',
    placeholder: ''
  }));
  form.appendChild(confirmWrap);

  const showWrap = document.createElement('div');
  showWrap.className = 'checkbox-wrap';
  const showCb = document.createElement('input');
  showCb.type = 'checkbox';
  showCb.id = 'show-passwords';
  const showLabel = document.createElement('label');
  showLabel.htmlFor = 'show-passwords';
  showLabel.textContent = 'Show passwords';
  showCb.addEventListener('change', () => {
    const type = showCb.checked ? 'text' : 'password';
    form.querySelectorAll('[data-field="password"] input, [data-field="confirmPassword"] input').forEach((i) => { i.type = type; });
  });
  showWrap.appendChild(showCb);
  showWrap.appendChild(showLabel);
  form.appendChild(showWrap);

  const submitBtn = Button({
    label: 'Create Account',
    className: 'primary-button',
    disabled: false
  });
  submitBtn.type = 'submit';
  form.appendChild(submitBtn);

  el.appendChild(form);
  return el;
}

export { UserCreationScreen };

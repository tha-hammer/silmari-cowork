'use strict';

import { Button } from '../common/Button.js';

/**
 * Setup complete: success icon, message, Launch button. Calls systemAPI.completeSetup() on Launch. Per specs/user-interface.md.
 * @param {object} opts - { onLaunch }
 * @returns {HTMLDivElement}
 */
function SetupCompleteScreen(opts) {
  const { onLaunch } = opts || {};
  const el = document.createElement('div');
  el.className = 'setup-screen complete-screen';

  const icon = document.createElement('div');
  icon.className = 'success-icon';
  icon.textContent = '✓';
  icon.setAttribute('aria-hidden', 'true');
  el.appendChild(icon);

  const h2 = document.createElement('h2');
  h2.textContent = 'Setup Complete!';
  el.appendChild(h2);

  const p = document.createElement('p');
  p.textContent = 'Your environment is ready. Click Launch to start using Silmari-Coworker.';
  el.appendChild(p);

  const btn = Button({
    label: 'Launch',
    className: 'primary-button',
    onClick: () => {
      if (window.systemAPI && typeof window.systemAPI.completeSetup === 'function') {
        window.systemAPI.completeSetup();
      }
      if (typeof onLaunch === 'function') onLaunch();
    }
  });
  el.appendChild(btn);

  return el;
}

export { SetupCompleteScreen };

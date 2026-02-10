'use strict';

import { Button } from '../common/Button.js';

/**
 * Welcome screen: logo, message, Get Started. Per specs/user-interface.md.
 * @param {object} opts - { onNext }
 * @returns {HTMLDivElement}
 */
function WelcomeScreen(opts) {
  const { onNext } = opts || {};
  const el = document.createElement('div');
  el.className = 'setup-screen welcome-screen';

  const logo = document.createElement('img');
  logo.src = '../../assets/images/logo.png';
  logo.alt = 'Silmari-Coworker';
  logo.className = 'logo';
  logo.onerror = () => { logo.style.display = 'none'; };
  el.appendChild(logo);

  const h1 = document.createElement('h1');
  h1.textContent = 'Welcome to Silmari-Coworker';
  el.appendChild(h1);

  const desc = document.createElement('p');
  desc.className = 'description';
  desc.textContent =
    'Your AI-powered development assistant, running securely in Windows Subsystem for Linux.';
  el.appendChild(desc);

  const btn = Button({ label: 'Get Started', className: 'primary-button', onClick: onNext });
  el.appendChild(btn);

  return el;
}

export { WelcomeScreen };

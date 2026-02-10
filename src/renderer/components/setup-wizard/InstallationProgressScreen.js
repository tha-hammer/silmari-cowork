'use strict';

import { ProgressBar } from '../common/ProgressBar.js';

/**
 * Installation progress: bootstrap via systemAPI, onSetupProgress for live output. Per specs/user-interface.md.
 * @param {object} opts - { onNext, onError }
 * @returns {HTMLDivElement}
 */
function InstallationProgressScreen(opts) {
  const { onNext, onError } = opts || {};
  const el = document.createElement('div');
  el.className = 'setup-screen progress-screen';

  const h2 = document.createElement('h2');
  h2.textContent = 'Setting Up Your Environment';
  el.appendChild(h2);

  const progressWrap = ProgressBar({ progress: 0 });
  el.appendChild(progressWrap);

  const currentStep = document.createElement('div');
  currentStep.className = 'current-step';
  currentStep.innerHTML = '<strong>Current Step:</strong> <span id="step-text">Starting...</span>';
  el.appendChild(currentStep);

  const terminal = document.createElement('div');
  terminal.className = 'terminal-output';
  terminal.setAttribute('aria-live', 'polite');
  el.appendChild(terminal);

  const help = document.createElement('p');
  help.className = 'help-text';
  help.textContent = 'This may take a few minutes...';
  el.appendChild(help);

  const api = window.systemAPI;
  if (!api) {
    if (typeof onError === 'function') onError(new Error('System API not available'));
    return el;
  }

  const unsub = api.onSetupProgress((data) => {
    const stepEl = el.querySelector('#step-text');
    if (stepEl && data.step) stepEl.textContent = data.step;
    if (data.progress != null && progressWrap.setProgress) progressWrap.setProgress(data.progress);
    const line = data.message || data.output || (typeof data === 'string' ? data : '');
    if (line) {
      const lineEl = document.createElement('div');
      lineEl.textContent = line;
      terminal.appendChild(lineEl);
      terminal.scrollTop = terminal.scrollHeight;
    }
  });

  api.bootstrap()
    .then(() => {
      if (typeof unsub === 'function') unsub();
      if (progressWrap.setProgress) progressWrap.setProgress(100);
      const stepEl = el.querySelector('#step-text');
      if (stepEl) stepEl.textContent = 'Complete';
      if (typeof onNext === 'function') onNext();
    })
    .catch((err) => {
      if (typeof unsub === 'function') unsub();
      if (typeof onError === 'function') onError(err);
    });

  return el;
}

export { InstallationProgressScreen };

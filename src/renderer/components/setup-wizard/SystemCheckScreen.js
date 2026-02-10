'use strict';

import { ProgressBar } from '../common/ProgressBar.js';

const CHECK_IDS = ['windows', 'virtualization', 'wsl2', 'ubuntu'];
const LABELS = {
  windows: 'Windows 10 (21H2 or later)',
  virtualization: 'Virtualization enabled',
  wsl2: 'WSL2 feature',
  ubuntu: 'Ubuntu distribution'
};

function iconFor(state) {
  if (state === 'complete') return '✓';
  if (state === 'checking' || state === 'in_progress') return '⏳';
  if (state === 'failed') return '✗';
  return '⏹';
}

/**
 * System check screen: runs checkSystem, installWSL2, installUbuntu; shows progress. Per specs/user-interface.md.
 * Uses window.systemAPI (checkSystem, installWSL2, installUbuntu).
 * @param {object} opts - { onNext, onError }
 * @returns {HTMLDivElement}
 */
function SystemCheckScreen(opts) {
  const { onNext, onError } = opts || {};
  const el = document.createElement('div');
  el.className = 'setup-screen system-check-screen';

  const h2 = document.createElement('h2');
  h2.textContent = 'System Requirements Check';
  el.appendChild(h2);

  const list = document.createElement('div');
  list.className = 'check-list';
  const items = {};
  CHECK_IDS.forEach((id) => {
    const row = document.createElement('div');
    row.className = 'check-item pending';
    row.dataset.check = id;
    row.innerHTML = `<span class="icon">${iconFor('pending')}</span><span>${LABELS[id]} (Pending)</span>`;
    list.appendChild(row);
    items[id] = row;
  });
  el.appendChild(list);

  const progressWrap = ProgressBar({ progress: 0 });
  el.appendChild(progressWrap);
  const setProgress = (p) => {
    const fill = progressWrap.querySelector('.fill');
    if (fill) fill.style.width = `${p}%`;
  };

  const statusMsg = document.createElement('div');
  statusMsg.className = 'status-message';
  statusMsg.textContent = 'Please wait while we set up your environment...';
  el.appendChild(statusMsg);

  function setCheck(id, state, labelSuffix = '') {
    const row = items[id];
    if (!row) return;
    row.className = `check-item ${state}`;
    const suffix = labelSuffix || (state === 'complete' ? 'Complete' : state === 'failed' ? 'Failed' : state === 'checking' || state === 'in_progress' ? '...' : 'Pending');
    row.innerHTML = `<span class="icon">${iconFor(state)}</span><span>${LABELS[id]} (${suffix})</span>`;
  }

  async function run() {
    const api = window.systemAPI;
    if (!api) {
      onError(new Error('System API not available'));
      return;
    }
    try {
      setCheck('windows', 'checking', 'Checking...');
      setCheck('virtualization', 'checking', 'Checking...');
      const sys = await api.checkSystem();
      setCheck('windows', sys.wslInstalled ? 'complete' : 'failed');
      setCheck('virtualization', sys.wsl2Enabled ? 'complete' : 'failed');
      setProgress(25);
      if (!sys.wslInstalled || !sys.wsl2Enabled) {
        onError(new Error('Windows or virtualization check failed. Ensure WSL2 is supported.'));
        return;
      }

      setCheck('wsl2', 'checking', 'Installing...');
      await api.installWSL2();
      setCheck('wsl2', 'complete');
      setProgress(50);

      setCheck('ubuntu', 'checking', 'Installing...');
      await api.installUbuntu();
      setCheck('ubuntu', 'complete');
      setProgress(100);
      statusMsg.textContent = 'System check complete.';
      if (typeof onNext === 'function') onNext();
    } catch (err) {
      statusMsg.textContent = err && err.message ? err.message : 'Setup failed.';
      setCheck('wsl2', 'failed');
      setCheck('ubuntu', 'failed');
      if (typeof onError === 'function') onError(err);
    }
  }

  run();
  return el;
}

export { SystemCheckScreen };

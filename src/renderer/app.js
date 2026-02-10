'use strict';

/**
 * Main application entry. Listens for show-setup-wizard / show-main-interface from main process
 * via appAPI (preload). Renders setup wizard (5 screens) or main interface placeholder. No Node leakage.
 */
import { WelcomeScreen } from './components/setup-wizard/WelcomeScreen.js';
import { SystemCheckScreen } from './components/setup-wizard/SystemCheckScreen.js';
import { UserCreationScreen } from './components/setup-wizard/UserCreationScreen.js';
import { InstallationProgressScreen } from './components/setup-wizard/InstallationProgressScreen.js';
import { SetupCompleteScreen } from './components/setup-wizard/SetupCompleteScreen.js';

const SCREENS = [
  WelcomeScreen,
  SystemCheckScreen,
  UserCreationScreen,
  InstallationProgressScreen,
  SetupCompleteScreen
];

function showSetupWizard(container) {
  let step = 0;

  function render() {
    container.innerHTML = '';
    const wizard = document.createElement('div');
    wizard.className = 'setup-wizard';
    const Screen = SCREENS[step];
    const goNext = () => {
      step += 1;
      if (step >= SCREENS.length) {
        showMainInterface(container);
        return;
      }
      render();
    };
    const screenEl = Screen({
      onNext: goNext,
      onError: (err) => {
        const msg = err && err.message ? err.message : 'An error occurred';
        if (wizard.querySelector('.error-message')) return;
        const errDiv = document.createElement('div');
        errDiv.className = 'error-message';
        errDiv.style.color = 'var(--error-color)';
        errDiv.textContent = msg;
        wizard.appendChild(errDiv);
      },
      onLaunch: () => {}
    });
    wizard.appendChild(screenEl);
    container.appendChild(wizard);
  }

  render();
}

function showMainInterface(container) {
  container.innerHTML = '';
  const main = document.createElement('div');
  main.className = 'main-interface';
  main.id = 'main-interface';
  main.innerHTML = '<div class="main-placeholder"><h1>Silmari-Coworker</h1><p>Setup complete. Main application UI (connection status, Claude interface) will appear here.</p></div>';
  container.appendChild(main);
}

function init() {
  const container = document.getElementById('app');
  if (!container) return;

  const appAPI = typeof window !== 'undefined' ? window.appAPI : null;
  if (appAPI && typeof appAPI.on === 'function') {
    appAPI.on('show-setup-wizard', () => showSetupWizard(container));
    appAPI.on('show-main-interface', () => showMainInterface(container));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

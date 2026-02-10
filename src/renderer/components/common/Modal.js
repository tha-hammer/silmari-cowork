'use strict';

/**
 * Modal overlay with content and optional close. No node leakage.
 * @param {object} opts - { title, bodyEl, onClose }
 * @returns {HTMLDivElement}
 */
function Modal(opts) {
  const { title = '', bodyEl, onClose } = opts || {};
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  if (title) overlay.setAttribute('aria-label', title);

  const box = document.createElement('div');
  box.className = 'modal-box';
  if (title) {
    const h = document.createElement('h2');
    h.textContent = title;
    box.appendChild(h);
  }
  if (bodyEl) box.appendChild(bodyEl);
  if (typeof onClose === 'function') {
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', onClose);
    box.appendChild(closeBtn);
  }
  overlay.appendChild(box);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && typeof onClose === 'function') onClose();
  });

  return overlay;
}

export { Modal };

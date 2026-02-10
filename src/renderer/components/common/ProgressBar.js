'use strict';

/**
 * Progress bar (0–100). No node leakage.
 * @param {object} opts - { progress }
 * @returns {HTMLDivElement}
 */
function ProgressBar(opts) {
  const { progress = 0 } = opts || {};
  const wrap = document.createElement('div');
  wrap.className = 'progress-bar-wrap';
  const bar = document.createElement('div');
  bar.className = 'progress-bar';
  const fill = document.createElement('div');
  fill.className = 'fill';
  fill.style.width = `${Math.min(100, Math.max(0, Number(progress)))}%`;
  bar.appendChild(fill);
  wrap.appendChild(bar);

  wrap.setProgress = function (p) {
    fill.style.width = `${Math.min(100, Math.max(0, Number(p)))}%`;
  };

  return wrap;
}

export { ProgressBar };

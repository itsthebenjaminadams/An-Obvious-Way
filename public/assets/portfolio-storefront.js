(() => {
  'use strict';

  const demoHashes = new Set(['#support-puzzle', '#report-demo-title']);

  function openLinkedDemo() {
    const hash = window.location.hash;
    if (!demoHashes.has(hash)) return;
    const summary = document.getElementById(hash.slice(1));
    const disclosure = summary?.closest('details[data-portfolio-lab]');
    if (!disclosure || disclosure.open) return;
    disclosure.open = true;
    // Keep the requested visible summary under the header rather than hiding it.
    window.requestAnimationFrame(() => {
      if (window.location.hash === hash && disclosure.open) {
        summary.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
  }

  openLinkedDemo();
  window.addEventListener('hashchange', openLinkedDemo);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (link?.href === window.location.href) openLinkedDemo();
  });
  // Back/Forward to this cached page should keep any manual disclosure choice.
})();

(() => {
  'use strict';

  const proof = document.querySelector('[data-fold-proof]');
  if (!proof) return;
  const controls = proof.querySelector('.fold-proof-switch');
  const status = proof.querySelector('.fold-proof-status');
  const buttons = [...proof.querySelectorAll('[data-fold-select]')];
  const stages = [...proof.querySelectorAll('[data-fold-stage]')];
  const outcomes = {
    before: 'Before: scroll to reach the quote button.',
    after: 'After: the quote button is visible without scrolling.'
  };
  if (!controls || !status || buttons.length !== 2 || stages.length !== 2) return;
  function select(stage) {
    if (stage !== 'before' && stage !== 'after') return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.foldSelect === stage));
    for (const item of stages) item.hidden = item.dataset.foldStage !== stage;
    status.textContent = outcomes[stage];
  }

  select('after');
  proof.classList.add('is-interactive');
  controls.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => select(button.dataset.foldSelect));
})();

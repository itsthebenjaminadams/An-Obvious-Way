(() => {
  'use strict';

  const stageIds = new Set(['process-goal','process-scope','handoff-check']);
  function revealLinkedHandoff() {
    const id = window.location.hash.slice(1);
    if (!stageIds.has(id)) return;
    const disclosure = document.getElementById(id)?.closest('details');
    if (disclosure) disclosure.open = true;
  }

  // Reveal before native fragment scrolling/focus. Don't steal focus on load
  // or reopen a manually collapsed disclosure on a cached history restore.
  revealLinkedHandoff();
  window.addEventListener('hashchange', revealLinkedHandoff);
})();

(() => {
  const list = document.querySelector?.('[data-handoff-checklist]');
  if (!list) return;
  const checks = [...list.querySelectorAll('input[type="checkbox"]')];
  const reset = list.querySelector('button');
  const status = list.querySelector('[role="status"]');
  if (!checks.length || !reset || !status) return;

  function sync() {
    const count = checks.filter(check => check.checked).length;
    status.textContent = count === checks.length ? 'All checks marked.' : `${count} of ${checks.length} checks marked.`;
  }
  for (const check of checks) {
    check.hidden = false;
    check.addEventListener('change', sync);
  }
  reset.hidden = false;
  status.hidden = false;
  reset.addEventListener('click', () => {
    for (const check of checks) check.checked = false;
    sync();
    checks[0].focus();
  });
  sync();
})();

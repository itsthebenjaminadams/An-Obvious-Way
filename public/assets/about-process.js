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
  const reset = list.querySelector('[data-handoff-reset]');
  const status = list.querySelector('[role="status"]');
  if (!checks.length || !reset || !status) return;

  function progress() {
    const count = checks.filter(check => check.checked).length;
    return count === checks.length ? 'All checks marked.' : `${count} of ${checks.length} checks marked.`;
  }

  function sync() { status.textContent = progress(); }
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

  const download = list.querySelector('[data-handoff-download]');
  const help = list.querySelector('#handoff-download-help');
  const checkLabels = checks.map(input => input.closest('label')?.textContent.trim());
  if (!download || !help || !('download' in document.createElement('a')) ||
      typeof URL.createObjectURL !== 'function' || checkLabels.some(label => !label)) return;
  download.hidden = false;
  help.hidden = false;
  download.addEventListener('click', () => {
    const lines = [
      'AOW project handoff worksheet',
      '',
      'Project or task:',
      'What should work when this is done?',
      '',
      'Before calling the work done',
      ...checks.map((input, index) => `[${input.checked ? 'x' : ' '}] ${checkLabels[index]}`),
      '',
      'Test notes',
      'Device, page or sample I used:',
      'What happened when I tried it:',
      'What to repeat or maintain:',
      'Anything still to resolve:',
      '',
      'https://anobviousway.com/about/#handoff-check',
      ''
    ];
    const link = document.createElement('a');
    let url;
    try {
      url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
      link.href = url;
      link.download = 'aow-project-handoff.txt';
      link.hidden = true;
      document.body.append(link);
      link.click();
      status.textContent = `Worksheet download started. ${progress()}`;
    } catch {
      status.textContent = `Couldn’t start the download. ${progress()}`;
    } finally {
      link.remove();
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
})();

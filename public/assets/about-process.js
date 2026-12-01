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

  const download = list.querySelector('[data-handoff-download]');
  const help = list.querySelector('#handoff-download-help');
  const toggle = list.querySelector('[data-handoff-text-toggle]');
  const panel = list.querySelector('#handoff-worksheet-text-panel');
  const field = list.querySelector('#handoff-worksheet-text');
  const checkLabels = checks.map(input => input.closest('label')?.textContent.trim());
  const canBuildWorksheet = checkLabels.every(Boolean);
  const canViewWorksheet = canBuildWorksheet && toggle && panel && field?.readOnly;

  function sync() {
    status.textContent = progress();
    if (canViewWorksheet && !panel.hidden) field.value = worksheetText();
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

  function worksheetText() {
    return [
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
    ].join('\n');
  }

  function revealWorksheet() {
    field.value = worksheetText();
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  }
  if (canViewWorksheet) {
    toggle.hidden = false;
    if (help) help.hidden = false;
    toggle.addEventListener('click', () => {
      if (panel.hidden) revealWorksheet();
      else {
        if (document.activeElement === field) toggle.focus();
        panel.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  if (!canBuildWorksheet || !download || !('download' in document.createElement('a')) ||
      typeof URL.createObjectURL !== 'function') return;
  download.hidden = false;
  if (help) help.hidden = false;
  download.addEventListener('click', () => {
    const link = document.createElement('a');
    let url;
    try {
      url = URL.createObjectURL(new Blob([worksheetText()], { type: 'text/plain;charset=utf-8' }));
      link.href = url;
      link.download = 'aow-project-handoff.txt';
      link.hidden = true;
      document.body.append(link);
      link.click();
      status.textContent = `Worksheet download started. ${progress()}`;
    } catch {
      if (canViewWorksheet) {
        const focused = document.activeElement === download;
        revealWorksheet();
        if (focused) {
          field.focus();
          field.select();
        }
        status.textContent = 'Couldn’t start the download. You can copy the worksheet text instead.';
      } else status.textContent = `Couldn’t start the download. ${progress()}`;
    } finally {
      link.remove();
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
})();

(() => {
  'use strict';

  // Treat the visible, fictional HTML table as the demo's sole data source.
  const statuses = new Map([['done', 'Done'], ['in progress', 'In progress']]);
  const cleanText = value => value.trim().replace(/\s+/g, ' ');

  function summarize(rows) {
    const accepted = [];
    const flagged = [];
    let hundredths = 0;
    let done = 0;
    let inProgress = 0;
    for (const [rawJob, rawOwner, rawHours, rawStatus] of rows) {
      const job = cleanText(rawJob);
      const owner = cleanText(rawOwner);
      const hours = cleanText(rawHours);
      const status = statuses.get(cleanText(rawStatus).toLowerCase());
      const validHours = /^\d+(?:\.\d{1,2})?$/.test(hours) && Number.isFinite(Number(hours));
      const problems = [];
      if (!job) problems.push('missing job');
      if (!owner) problems.push('missing owner');
      if (!validHours) problems.push('hours must be a non-negative number with at most two decimal places');
      if (!status) problems.push('status must be “Done” or “In progress”');
      if (problems.length) {
        flagged.push({ job: job || 'Unnamed job', problems });
        continue;
      }
      const hoursHundredths = Math.round(Number(hours) * 100);
      accepted.push([job, owner, (hoursHundredths / 100).toFixed(2), status]);
      hundredths += hoursHundredths;
      if (status === 'Done') done += 1;
      else inProgress += 1;
    }
    return { accepted, flagged, hours: (hundredths / 100).toFixed(2), done, inProgress };
  }

  // Export only the cleaned rows of the last completed run, never the raw table.
  function reportCsv(rows) {
    const quote = value => '"' + value.replace(/"/g, '""') + '"';
    // Spreadsheet apps may interpret a leading formula marker even in a quoted CSV cell.
    const safeText = value => /^[=+@-]/.test(value) ? "'" + value : value;
    const lines = rows.map(([job, owner, hours, status]) =>
      [safeText(job), safeText(owner), hours, safeText(status)].map(quote).join(','));
    return ['Job,Owner,Hours,Status', ...lines].join('\r\n') + '\r\n';
  }

  const demo = document.querySelector('[data-report-demo]');
  if (!demo) return;
  const get = selector => demo.querySelector('[data-report-' + selector + ']');
  const input = get('input');
  const controls = get('controls');
  const run = get('run');
  const reset = get('reset');
  const result = get('result');
  const copyCsv = get('copy-csv');
  const csvText = get('csv-text');
  const csvStatus = get('csv-status');
  const manualCsv = get('manual-csv');
  const canCopyCsv = copyCsv && csvText && csvStatus && manualCsv;
  let csvOperation = 0;
  const status = get('status');
  const cleaned = get('cleaned');
  const flags = get('flags');
  const findings = get('findings');
  const reviewActions = get('review-actions');
  const reviewButtons = Array.from(demo.querySelectorAll('[data-report-review]'));
  const acceptedCount = get('accepted');
  const flaggedCount = get('flagged');
  const hours = get('hours');
  const byStatus = get('by-status');
  const repairPanel = get('repair-panel');
  const repairMeter = get('repair-meter');
  const repairCount = get('repair-count');
  const repairApply = get('repair-apply');
  const clearMessage = get('clear');
  const editState = get('edit-state');
  const snapshot = get('snapshot');
  const repairs = Array.from(demo.querySelectorAll('[data-report-repair]'));
  const repairColumns = { owner: 1, hours: 2, status: 3 };
  const repairJobs = new Set(repairs.map(select => select.dataset.job));
  if (![input, controls, run, reset, result, status, cleaned, flags, acceptedCount, flaggedCount, hours, byStatus, repairPanel, repairMeter, repairCount, repairApply, clearMessage, editState, snapshot].every(Boolean) || !repairJobs.size) return;

  // Keep the source values separate from the interactive annotations.
  const rawRows = Array.from(input.rows, row => ({
    cell: row.cells[0],
    values: Array.from(row.cells, cell => cell.textContent),
  }));
  const rowGuide = get('row-guide');

  function makeText(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }

  function focusReview(target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  for (const button of reviewButtons) {
    if (findings) button.addEventListener('click', () => focusReview(findings));
  }

  function flagItem({ job, problems }) {
    const item = makeText('li', job + ': ' + problems.join('; ') + '.');
    const selection = repairs.find(control => control.dataset.job === job);
    if (!selection) return item;
    const action = makeText('button', 'Edit ' + job);
    action.type = 'button';
    action.className = 'btn secondary report-fix-row';
    action.setAttribute('aria-controls', selection.id);
    action.addEventListener('click', () => focusReview(selection));
    item.append(action);
    return item;
  }

  function showRawRowGuides(summary) {
    if (!rowGuide) return;
    rowGuide.hidden = !summary;
    const byJob = new Map(summary?.flagged.map(flag => [flag.job, flag]));
    for (const {cell, values} of rawRows) {
      cell.querySelector('.report-row-guide')?.remove();
      const job = cleanText(values[0]);
      if (!summary || !repairJobs.has(job)) continue;
      const selection = repairs.find(control => control.dataset.job === job);
      const flag = byJob.get(job);
      const annotation = document.createElement('div');
      annotation.className = 'report-row-guide';
      if (flag && selection) {
        const issue = makeText('span', ({
          owner: 'Missing owner',
          hours: 'Invalid hours',
          status: 'Unrecognized status',
        })[selection.dataset.reportRepair]);
        issue.id = selection.id + '-raw-issue';
        annotation.append(issue);
        const action = makeText('button', 'Fix ' + job);
        action.type = 'button';
        action.className = 'btn secondary report-row-fix';
        action.setAttribute('aria-describedby', issue.id);
        action.setAttribute('aria-controls', selection.id);
        action.addEventListener('click', () => focusReview(selection));
        annotation.append(action);
      } else {
        annotation.append(makeText('span', 'Included after repair'));
      }
      cell.append(annotation);
    }
  }

  let applied = null;
  let pending = false;
  function syncPending() {
    const next = applied !== null && repairs.some((selection, index) => selection.value !== applied[index]);
    if (next === pending) return;
    pending = next;
    repairPanel.dataset.pending = String(pending);
    editState.textContent = pending ? 'Changes not applied. Rerun to update the report.' : '';
    snapshot.hidden = !pending;
    if (canCopyCsv) copyCsv.textContent = pending ? 'Copy CSV from last run' : 'Copy cleaned sample CSV';
  }

  function runReport() {
    const rows = rawRows.map(({values}) => [...values]);
    const byJob = new Map(rows.map(row => [cleanText(row[0]), row]));
    for (const selection of repairs) {
      const row = byJob.get(selection.dataset.job);
      const column = repairColumns[selection.dataset.reportRepair];
      if (row && Number.isInteger(column) && selection.value !== '') row[column] = selection.value;
    }
    const summary = summarize(rows);
    const repaired = summary.accepted.filter(([job]) => repairJobs.has(job)).length;
    const completed = repaired === repairJobs.size;
    const cleanRows = summary.accepted.map(([job, owner, hours, status]) => {
      const row = document.createElement('tr');
      const title = makeText('th', job);
      title.scope = 'row';
      row.append(title, makeText('td', owner), makeText('td', hours), makeText('td', status));
      return row;
    });
    cleaned.replaceChildren(...cleanRows);
    flags.replaceChildren(...summary.flagged.map(flagItem));
    showRawRowGuides(summary);
    if (findings && reviewActions) {
      const count = summary.flagged.length;
      reviewActions.hidden = count === 0;
      for (const button of reviewButtons) {
        button.hidden = count === 0;
        button.textContent = count === 1 ? 'Review 1 flagged row' : 'Review ' + count + ' flagged rows';
      }
    }
    acceptedCount.textContent = summary.accepted.length;
    flaggedCount.textContent = summary.flagged.length;
    hours.textContent = summary.hours;
    byStatus.textContent = summary.done + ' done · ' + summary.inProgress + ' in progress';
    flags.hidden = summary.flagged.length === 0;
    clearMessage.hidden = summary.flagged.length !== 0;
    repairMeter.max = repairJobs.size;
    repairMeter.value = repaired;
    repairCount.textContent = repaired + ' of ' + repairJobs.size + ' repaired';
    repairPanel.dataset.cleared = String(completed);
    applied = repairs.map(selection => selection.value);
    syncPending();
    repairPanel.hidden = false;
    if (canCopyCsv) {
      csvOperation += 1;
      csvText.value = reportCsv(summary.accepted);
      csvStatus.textContent = '';
    }
    result.hidden = false;
    reset.disabled = false;
    status.textContent = 'Report ready: ' + summary.accepted.length + ' included, ' + summary.flagged.length + ' flagged, ' + summary.hours + ' total hours. ' + repaired + ' of ' + repairJobs.size + ' challenge rows repaired.';
  }
  if (canCopyCsv) {
    copyCsv.addEventListener('click', async () => {
      const operation = ++csvOperation;
      const focus = document.activeElement;
      csvStatus.textContent = '';
      try {
        // Textarea values normalize line endings; export standard CSV CRLF.
        await navigator.clipboard.writeText(csvText.value.replace(/\r?\n/g, '\r\n'));
        if (operation === csvOperation) csvStatus.textContent = 'Copied the cleaned sample CSV from the last run.';
      } catch {
        if (operation !== csvOperation) return;
        manualCsv.open = true;
        if (document.activeElement === focus && focus === copyCsv) {
          csvText.focus();
          csvText.select();
        }
        csvStatus.textContent = 'Automatic copy is unavailable. The selectable CSV is from the last run.';
      }
    });
  }
  run.addEventListener('click', runReport);
  repairApply.addEventListener('click', runReport);

  repairs.forEach(selection => {
    selection.addEventListener('change', syncPending);
  });

  reset.addEventListener('click', () => {
    result.hidden = true;
    if (canCopyCsv) {
      csvOperation += 1;
      csvText.value = '';
      csvStatus.textContent = '';
      manualCsv.open = false;
    }
    repairPanel.hidden = true;
    if (reviewActions) reviewActions.hidden = true;
    repairPanel.dataset.cleared = 'false';
    applied = null;
    syncPending();
    repairs.forEach(selection => { selection.selectedIndex = 0; });
    repairMeter.value = 0;
    repairCount.textContent = '0 of ' + repairJobs.size + ' repaired';
    clearMessage.hidden = true;
    cleaned.replaceChildren();
    flags.replaceChildren();
    showRawRowGuides(null);
    run.focus();
    reset.disabled = true;
    status.textContent = 'Demo reset. The original sample rows are unchanged.';
  });

  controls.hidden = false;
})();

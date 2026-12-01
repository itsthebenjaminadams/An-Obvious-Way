(() => {
  'use strict';

  const form = document.querySelector('[data-workload]');
  const minutes = form?.querySelector('[data-workload-minutes]');
  const runs = form?.querySelector('[data-workload-runs]');
  const period = form?.querySelector('[data-workload-period]');
  const result = form?.querySelector('[data-workload-result]');
  const handoff = form?.querySelector('[data-workload-handoff]');
  const copy = form?.querySelector('[data-workload-copy]');
  const manual = form?.querySelector('[data-workload-manual]');
  const summary = form?.querySelector('[data-workload-summary]');
  const status = form?.querySelector('[data-workload-copy-status]');
  const example = form?.querySelector('[data-workload-example]');
  const forward = form?.querySelector('[data-workload-continue]');
  if (!minutes || !runs || !period || !result) return;
  const canShare = handoff && copy && manual && summary && status;
  let copyOperation = 0;
  let estimateState = 'empty';

  function resetSummary() {
    if (!canShare) return;
    copyOperation++;
    handoff.hidden = true;
    manual.hidden = true;
    summary.value = '';
    status.textContent = '';
  }

  function duration(total) {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    const parts = [];
    if (hours) parts.push(`${hours.toLocaleString('en-US')} ${hours === 1 ? 'hour' : 'hours'}`);
    if (rest) parts.push(`${rest} ${rest === 1 ? 'minute' : 'minutes'}`);
    return parts.join(' ');
  }

  function calculate() {
    resetSummary();
    estimateState = 'empty';
    if (!form.checkValidity()) { result.textContent = ''; return; }
    const monthly = period.value === 'month';
    const unit = monthly ? 'month' : 'week';
    const count = runs.valueAsNumber;
    const total = minutes.valueAsNumber * count;
    const maxHours = (monthly ? 31 : 7) * 24;
    if (total > maxHours * 60) {
      result.textContent = `That adds up to more than ${maxHours} hours in a ${unit}. Check the minutes and runs for one person.`;
      return;
    }
    estimateState = 'calculated';
    result.textContent = monthly
      ? `${duration(total)} per month. ${duration(total * 12)} over 12 months at the same pace.`
      : `${duration(total)} per week. ${duration(total * 4)} over four weeks.`;
    if (canShare) {
      summary.value = `Current workload for one person: ${duration(minutes.valueAsNumber)} per run, ${count.toLocaleString('en-US')} ${count === 1 ? 'run' : 'runs'} per ${unit} (${duration(total)} per ${unit}). Estimate of time spent today, not savings.`;
      handoff.hidden = false;
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  form.addEventListener('input', ({ target }) => {
    if (target !== minutes && target !== runs && target !== period) return;
    resetSummary();
    if (estimateState === 'calculated') {
      estimateState = 'changed';
      result.textContent = 'Inputs changed. Choose Calculate current workload to update the summary.';
    } else if (estimateState === 'empty') {
      result.textContent = '';
    }
  });
  form.addEventListener('reset', () => {
    estimateState = 'empty';
    result.textContent = '';
    resetSummary();
  });
  example?.addEventListener('click', () => {
    minutes.value = '90';
    runs.value = '1';
    period.value = 'month';
    calculate();
  });
  forward?.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!summary?.value || handoff.hidden) return;
    try { sessionStorage.setItem('aow-workload-handoff', summary.value); }
    catch {
      event.preventDefault();
      manual.hidden = false;
      summary.focus();
      summary.select();
      status.textContent = 'This tab cannot carry the estimate. Copy the selected summary, then use the workflow quote link below.';
    }
  });
  if (canShare) copy.addEventListener('click', async () => {
    if (handoff.hidden || !summary.value) return;
    const operation = ++copyOperation;
    const originalFocus = document.activeElement;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(summary.value);
      if (operation !== copyOperation) return;
      if (document.activeElement !== summary) manual.hidden = true;
      status.textContent = 'Workload summary copied. Paste it into your quote email.';
    } catch {
      if (operation !== copyOperation) return;
      manual.hidden = false;
      if (document.activeElement === originalFocus && originalFocus === copy) {
        summary.focus();
        summary.select();
        status.textContent = 'Automatic copy is unavailable. Copy the selected workload summary.';
      } else {
        status.textContent = 'Automatic copy is unavailable. Select and copy the workload summary above.';
      }
    }
  });
  form.hidden = false;
})();

(() => {
  'use strict';
  const section = document.querySelector('[data-private-quote]');
  if (!section) return;
  const pick = key => section.querySelector('[data-draft-' + key + ']');
  const form = section.querySelector('form');
  const topic = pick('topic'), need = pick('need'), result = pick('result'), imported = pick('import'), workload = pick('workload');
  const remove = pick('remove'), preview = pick('preview'), output = pick('text'), status = pick('status');
  const copy = pick('copy'), save = pick('save'), back = pick('return');
  if (!form || !topic || !need || !result || !imported || !workload || !remove || !preview || !output || !status || !copy || !save) return;

  const subjects = new Map([
    ['general','AOW quote request'], ['support','AOW quote request: Tech support'],
    ['web','AOW quote request: Web development'], ['automation','AOW quote request: Workflow automation']
  ]);
  const returnLabels = new Map([
    ['general','general'], ['support','tech support'], ['web','website'], ['automation','automation']
  ]);
  function syncTopic() {
    imported.hidden = !workload.value || topic.value !== 'automation';
    if (!back) return;
    const label = returnLabels.get(topic.value);
    back.href = label ? '#quote-' + topic.value : '#quote-choices';
    back.textContent = label ? 'Back to ' + label + ' quote options' : 'Back to quote choices';
  }
  let operation = 0;
  function invalidate() {
    operation++;
    preview.hidden = true;
    output.value = '';
    status.textContent = '';
  }
  function clearImport() {
    workload.value = '';
    imported.hidden = true;
  }
  if (location.hash === '#quote-automation') {
    const paths = new URLSearchParams(location.search).getAll('from');
    if (paths.length === 1 && paths[0] === 'workload') {
      try {
        const candidate = sessionStorage.getItem('aow-workload-handoff');
        sessionStorage.removeItem('aow-workload-handoff');
        if (candidate && candidate.length < 240 && /^Current workload for one person: [\d,a-z ()]+(?:week|month)\)\. Estimate of time spent today, not savings\.$/.test(candidate)) {
          workload.value = candidate;
          topic.value = 'automation';
          imported.hidden = false;
          status.textContent = 'Workload summary added for this visit. Nothing was sent.';
          const entry = document.querySelector('[data-draft-import-entry]');
          if (entry) entry.hidden = false;
        }
      } catch { /* The original quote choices remain available. */ }
    }
  }
  syncTopic();
  form.addEventListener('input', () => { invalidate(); syncTopic(); });
  form.addEventListener('reset', event => {
    // Keep the chosen service, even when this draft was opened from a service card.
    event.preventDefault();
    need.value = '';
    result.value = '';
    clearImport();
    invalidate();
    syncTopic();
    status.textContent = 'Draft cleared.';
  });
  remove.addEventListener('click', () => {
    clearImport();
    invalidate();
    need.focus();
    status.textContent = 'Workload summary removed.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    invalidate();
    const cleaned = need.value.trim();
    if (!cleaned) {
      status.textContent = 'Add a few words about what needs to change.';
      need.focus();
      return;
    }
    const lines = ['To: contact@anobviousway.com', 'Subject: ' + (subjects.get(topic.value) || subjects.get('general')), '', 'Hi AOW,', '', 'What I need help with:', cleaned];
    if (result.value.trim()) lines.push('', 'A good result would be:', result.value.trim());
    if (workload.value && topic.value === 'automation') lines.push('', workload.value);
    lines.push('', 'Thanks!');
    output.value = lines.join('\n');
    preview.hidden = false;
    output.focus({ preventScroll: true });
    output.scrollIntoView({ block: 'nearest' });
    status.textContent = 'Draft ready. Nothing was sent.';
  });
  copy.addEventListener('click', async () => {
    if (!output.value) return;
    const current = ++operation;
    try {
      await navigator.clipboard.writeText(output.value);
      if (current === operation) status.textContent = 'Draft copied. Paste it into your own email.';
    } catch {
      if (current !== operation) return;
      output.focus();
      output.select();
      status.textContent = 'Automatic copy is unavailable. Copy the selected draft.';
    }
  });
  save.addEventListener('click', () => {
    if (!output.value) return;
    try {
      const url = URL.createObjectURL(new Blob([output.value], { type: 'text/plain;charset=utf-8' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'aow-quote-draft.txt';
      document.body.append(download);
      download.click();
      download.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      status.textContent = 'Download requested. Nothing was sent.';
    } catch {
      output.focus();
      output.select();
      status.textContent = 'Could not start the download. You can copy the selected draft.';
    }
  });
  for (const entry of document.querySelectorAll('[data-draft-entry]')) {
    entry.hidden = false;
    const chosen = entry.dataset.draftTopicLink;
    if (!subjects.has(chosen)) continue;
    entry.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (topic.value === chosen) return; // A repeat visit preserves an existing preview.
      topic.value = chosen;
      invalidate();
      syncTopic();
    });
  }
  section.hidden = false;
})();

(() => {
  'use strict';
  const section = document.querySelector('[data-private-quote]');
  if (!section) return;
  const pick = key => section.querySelector('[data-draft-' + key + ']');
  const form = section.querySelector('form');
  const heading = section.querySelector('#quote-compose-title');
  const topic = pick('topic'), need = pick('need'), result = pick('result'), imported = pick('import'), workload = pick('workload');
  const remove = pick('remove'), preview = pick('preview'), output = pick('text'), status = pick('status');
  const copy = pick('copy'), save = pick('save'), back = pick('return');
  const email = pick('open'), emailNote = pick('email-note');
  const needLength = pick('need-length'), resultLength = pick('result-length');
  const webmail = pick('webmail'), webmailSubject = pick('webmail-subject'), webmailBody = pick('webmail-body');
  if (!form || !topic || !need || !result || !needLength || !resultLength || !imported || !workload || !remove || !preview || !output || !status || !copy || !save) return;

  // Keep a complete paste visible. The limits apply when building the draft.
  const limits = [[need, needLength, 600], [result, resultLength, 500]];
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

  function characterCount(value) {
    // Plain ASCII takes the fast path. Textarea line breaks are normalized to LF.
    if (!/[^\x00-\x7f]/.test(value)) return value.length;
    let count = 0;
    for (const _ of segmenter ? segmenter.segment(value) : value) count++;
    return count;
  }

  function syncLengths() {
    let firstOverLimit = null;
    for (const [field, message, max] of limits) {
      const count = characterCount(field.value);
      const extra = count - max;
      if (extra > 0) {
        field.setAttribute('aria-invalid', 'true');
        message.textContent = `${count} / ${max} characters. Remove ${extra} ${extra === 1 ? 'character' : 'characters'} to build the draft.`;
        firstOverLimit ??= field;
      } else {
        field.removeAttribute('aria-invalid');
        message.textContent = `${count} / ${max} characters.`;
      }
    }
    return firstOverLimit;
  }

  const subjects = new Map([
    ['general','AOW quote request'], ['support','AOW quote request: Tech support'],
    ['web','AOW quote request: Web development'], ['automation','AOW quote request: Workflow automation']
  ]);
  const returnLabels = new Map([
    ['general','general'], ['support','tech support'], ['web','website'], ['automation','automation']
  ]);
  const promptExamples = new Map([
    ['general', ['I’m not sure if I need a fix or a new setup.',
      'I’d like to know what to tackle first.']],
    ['support', ['My Windows laptop drops Wi-Fi during video calls.',
      'I can get through a video call without reconnecting.']],
    ['web', ['On phones, customers can’t find my quote button.',
      'A customer can find the quote button and use it from their phone.']],
    ['automation', ['Every Friday I clean up a spreadsheet and total the hours by job.',
      'I can go from the weekly export to totals, with unusual rows flagged for review.']]
  ]);
  const websiteProjects = new Map([
    ['one-page', ['Fix one page',
      'On this page, customers can’t find the quote button when they use a phone.',
      'Customers can find and use the quote button without hunting for it.']],
    ['redesign', ['Redesign an existing site',
      'Our services and contact pages are hard to navigate. Our current domain needs to stay.',
      'Visitors can find the right service and reach the contact page on a phone.']],
    ['first-site', ['Build a first site',
      'I need a first site that explains my services to local customers.',
      'Someone can see what I offer and request a quote from their phone.']]
  ]);
  const websiteField = pick('web-project-field'), websiteSelect = pick('web-project');
  const websiteNote = document.querySelector('[data-web-project-note]');
  const needHint = pick('need-hint'), resultHint = pick('result-hint');
  if (websiteField && websiteSelect && (location.hash === '#quote-web' || location.hash === '#quote-compose-web')) {
    const projects = new URLSearchParams(location.search).getAll('project');
    if (projects.length === 1 && websiteProjects.has(projects[0])) {
      websiteSelect.value = projects[0];
      if (websiteNote) {
        websiteNote.textContent = 'Selected: ' + websiteProjects.get(projects[0])[0] + '. Use “Build a website draft here” to include or change this choice.';
        websiteNote.hidden = false;
      }
    }
  }
  function websiteProject() {
    return topic.value === 'web' && websiteField && websiteSelect ? websiteProjects.get(websiteSelect.value) : null;
  }
  const importNotice = document.querySelector('[data-draft-import-entry]');
  function syncImport() {
    const available = Boolean(workload.value);
    imported.hidden = !available || topic.value !== 'automation';
    if (importNotice) importNotice.hidden = !available;
  }
  function syncTopic() {
    if (websiteField && websiteSelect) {
      websiteField.hidden = topic.value !== 'web';
      websiteSelect.disabled = websiteField.hidden;
      if (websiteNote && !websiteNote.hidden) {
        const choice = websiteProjects.get(websiteSelect.value);
        websiteNote.textContent = choice
          ? 'Selected: ' + choice[0] + '. Use “Build a website draft here” to include or change this choice.'
          : 'No website project type selected. You can choose one in the draft.';
      }
    }
    const project = websiteProject();
    const [needExample, resultExample] = project ? project.slice(1) : promptExamples.get(topic.value) || promptExamples.get('general');
    for (const [hint, example] of [[needHint, needExample], [resultHint, resultExample]]) {
      const text = `Example: “${example}”`;
      if (hint && hint.textContent !== text) hint.textContent = text;
    }
    syncImport();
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
    if (email) {
      email.removeAttribute('href');
      email.hidden = true;
    }
    if (emailNote) {
      emailNote.hidden = true;
      emailNote.textContent = '';
    }
    if (webmail && webmailSubject && webmailBody) {
      webmail.open = false;
      webmailSubject.value = '';
      webmailBody.value = '';
      webmail.dispatchEvent(new Event('aow:quote-template-reset'));
    }
    status.textContent = '';
  }
  function clearImport() {
    workload.value = '';
    syncImport();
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
          status.textContent = 'Workload summary added for this visit. Nothing was sent.';
        }
      } catch { /* The original quote choices remain available. */ }
    }
  }
  syncTopic();
  syncLengths();
  form.addEventListener('input', () => { invalidate(); syncTopic(); syncLengths(); });
  form.addEventListener('reset', event => {
    // Keep the chosen service, even when this draft was opened from a service card.
    event.preventDefault();
    need.value = '';
    result.value = '';
    syncLengths();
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
    const tooLong = syncLengths();
    if (tooLong) {
      status.textContent = 'Draft not built. Shorten the highlighted text first.';
      tooLong.focus();
      return;
    }
    const cleaned = need.value.trim();
    if (!cleaned) {
      status.textContent = 'Add a few words about what needs to change.';
      need.focus();
      return;
    }
    const subject = subjects.get(topic.value) || subjects.get('general');
    const body = ['Hi AOW,'];
    const project = websiteProject();
    if (project) body.push('', 'Website project: ' + project[0]);
    body.push('', 'What I need help with:', cleaned);
    if (result.value.trim()) body.push('', 'A good result would be:', result.value.trim());
    if (workload.value && topic.value === 'automation') body.push('', workload.value);
    body.push('', 'Thanks!');
    output.value = ['To: contact@anobviousway.com', 'Subject: ' + subject, '', ...body].join('\n');
    if (webmailSubject && webmailBody) {
      webmailSubject.value = subject;
      webmailBody.value = body.join('\n');
    }
    prepareEmail(subject, body);
    preview.hidden = false;
    output.focus({ preventScroll: true });
    output.scrollIntoView({ block: 'nearest' });
    status.textContent = 'Draft ready. Nothing was sent.';
  });
  function prepareEmail(subject, body) {
    if (!email || !emailNote) return;
    let href = '';
    try {
      const content = body.join('\n').replace(/\r\n?|\n/g, '\r\n');
      href = 'mailto:contact@anobviousway.com?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(content);
    } catch { /* Keep the copy and text-file options available. */ }
    emailNote.hidden = false;
    // Long encoded links can be truncated by email apps. Keep all text in the preview.
    if (!href || href.length > 1800) {
      emailNote.textContent = 'To keep your full draft, use Copy draft or Save text file, or open the webmail fields below.';
      return;
    }
    email.href = href;
    email.hidden = false;
    emailNote.textContent = 'Opens a draft in your email app. Review it there before sending, or use the webmail fields below.';
  }

  copy.addEventListener('click', async () => {
    if (!output.value) return;
    const current = ++operation;
    const originalFocus = document.activeElement;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(output.value);
      if (current === operation) status.textContent = 'Full draft copied. Use the webmail fields for separate copies of the subject and message.';
    } catch {
      if (current !== operation) return;
      if (document.activeElement === originalFocus) {
        output.focus();
        output.select();
        status.textContent = 'Automatic copy is unavailable. Copy the selected draft.';
      } else {
        status.textContent = 'Automatic copy is unavailable. Select and copy the text in Draft preview.';
      }
    }
  });
  save.addEventListener('click', () => {
    if (!output.value) return;
    operation++;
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
  const linkedTopics = new Map([
    ['#quote-compose-support', 'support'],
    ['#quote-compose-web', 'web'],
    ['#quote-compose-automation', 'automation']
  ]);
  function chooseTopic(chosen) {
    if (topic.value === chosen) return;
    topic.value = chosen;
    invalidate();
    syncTopic();
  }
  function applyLinkedTopic(focusHeading = false) {
    const chosen = linkedTopics.get(location.hash);
    if (!chosen) return;
    chooseTopic(chosen);
    if (focusHeading && heading) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', () => applyLinkedTopic(true));

  function connectEntry(entry, chosen) {
    if (!entry || !subjects.has(chosen)) return;
    entry.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      chooseTopic(chosen); // A repeat visit preserves an existing preview.
      if (linkedTopics.get(location.hash) === chosen) {
        // A repeat activation is already at this URL; let the visible heading
        // keep focus instead of a native jump to the empty hash marker.
        event.preventDefault();
        applyLinkedTopic(true);
      }
    });
  }
  for (const entry of document.querySelectorAll('[data-draft-entry]')) {
    entry.hidden = false;
    connectEntry(entry, entry.dataset.draftTopicLink);
  }
  connectEntry(importNotice?.querySelector('a'), 'automation');
  section.hidden = false;
  applyLinkedTopic(true);
})();

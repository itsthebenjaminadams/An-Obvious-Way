(() => {
  'use strict';

  const demoHashes = new Set(['#support-puzzle', '#report-demo-title']);
  const workedExamples = new Map([['#worked-report', '[data-report-worked]'], ['#worked-wifi', '[data-support-worked]']]);

  function openLinkedDemo() {
    const hash = window.location.hash;
    if (workedExamples.has(hash)) {
      const heading = document.getElementById(hash.slice(1));
      const example = heading?.closest(workedExamples.get(hash));
      const lab = example?.closest('details[data-portfolio-lab]');
      if (!heading || !example || !lab) return;
      lab.open = true;
      example.open = true;
      window.requestAnimationFrame(() => {
        if (window.location.hash !== hash || !lab.open || !example.open) return;
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
      return;
    }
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
  const resizeProof = setupResize(proof, status, stages);
  function select(stage, announce = false) {
    if (stage !== 'before' && stage !== 'after') return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.foldSelect === stage));
    for (const item of stages) item.hidden = item.dataset.foldStage !== stage;
    if (resizeProof) resizeProof.update(announce);
    else status.textContent = outcomes[stage];
  }

  select(resizeProof?.initial || 'after');
  proof.classList.add('is-interactive');
  controls.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => select(button.dataset.foldSelect, true));

  function setupResize(proof, status, stageItems) {
    const resize = proof.querySelector('[data-fold-resize]');
    if (!resize) return;
    const slider = resize.querySelector('input[type="range"]');
    const label = resize.querySelector('[data-fold-height-label]');
    const presets = [...resize.querySelectorAll('[data-fold-height]')];
    const stages = stageItems.map(item => ({
      item,
      top: Number(item.dataset.buttonTop),
      bottom: Number(item.dataset.buttonBottom),
      caption: item.querySelector('[data-fold-outcome]')
    }));
    if (!slider || !label || stages.some(({top,bottom,caption}) => !Number.isFinite(top) || top <= 0 || !Number.isFinite(bottom) || bottom <= top || !caption)) return;
    const fitGroup = resize.querySelector('[data-fold-fit-points]');
    const fitPoints = [...(fitGroup?.querySelectorAll('[data-fold-fit]') || [])].flatMap(button => {
      const layout = button.dataset.foldFit;
      const stage = stages.find(({item}) => item.dataset.foldStage === layout);
      if (!stage || stage.bottom < Number(slider.min) || stage.bottom > Number(slider.max)) return [];
      const label = layout === 'before' ? 'Before' : 'After';
      button.textContent = `${label} fits at ${stage.bottom} px`;
      button.addEventListener('click', () => {
        slider.value = String(stage.bottom);
        select(layout, true);
      });
      return [{button, stage}];
    });
    if (fitGroup && fitPoints.length === stages.length) fitGroup.hidden = false;
    // A full history traversal can recreate this document. The browser may
    // remember the slider value but not which diagram the visitor selected.
    const shared = readHistoryView(slider) || readSharedView(slider);
    if (shared) slider.value = String(shared.height);
    const syncShare = setupViewShare(proof);
    // Map heights to the same vertical scale for both layout diagrams.
    const scale = pixels => `${pixels / 9}%`;
    for (const {item,top,bottom} of stages) {
      item.style.setProperty('--button-top', scale(top));
      item.style.setProperty('--button-height', scale(bottom - top));
    }
    function update(announce = false) {
      const px = Number(slider.value);
      proof.style.setProperty('--viewport-bottom', scale(px));
      label.textContent = `${px} px`;
      for (const preset of presets) {
        preset.setAttribute('aria-pressed', String(Number(preset.dataset.foldHeight) === px));
      }
      for (const {button, stage} of fitPoints) {
        button.setAttribute('aria-pressed', String(!stage.item.hidden && stage.bottom === px));
      }
      let outcome = '';
      for (const {item,top,bottom,caption} of stages) {
        const gap = px - top;
        const location = gap === 0 ? 'Button starts right at the bottom edge.' :
          `Button starts ${Math.abs(gap)} px ${gap > 0 ? 'above' : 'below'} the bottom edge.`;
        const size = bottom - top;
        const visible = Math.min(size, Math.max(0, gap));
        const state = visible === size ? 'full' : visible > 0 ? 'partial' : 'hidden';
        const detail = state === 'full' ? 'Whole button visible.' :
          state === 'partial' ? `Partly visible: ${visible} of ${size} px. Scroll to see the whole button.` :
          'Not visible until you scroll.';
        const result = `${location} ${detail}`;
        caption.textContent = result;
        item.dataset.foldVisibility = state;
        item.style.setProperty('--button-visible', `${visible / size * 100}%`);
        if (!item.hidden) outcome = result;
      }
      slider.setAttribute('aria-valuetext', `${px} pixels. ${outcome}`);
      syncShare?.(stages[0].item.hidden ? 'after' : 'before', px);
      if (announce) {
        rememberView();
        const layout = stages[0].item.hidden ? 'After' : 'Before';
        status.textContent = `${layout}: ${px} px window. ${outcome}`;
      } else if (status.textContent) status.textContent = '';
    }
    function rememberView() {
      const history = window.history;
      if (!history) return;
      const choice = { layout: stages[0].item.hidden ? 'after' : 'before', height: Number(slider.value) };
      const existing = history.state;
      if (existing?.aowLaptopComparison?.layout === choice.layout &&
          existing.aowLaptopComparison.height === choice.height) return;
      try {
        // Keep only a layout choice and height on this entry; no URL change or storage.
        history.replaceState({ ...existing, aowLaptopComparison: choice }, '');
      } catch { /* History writes can be unavailable; the comparison still works. */ }
    }
    slider.addEventListener('input', () => update());
    slider.addEventListener('change', rememberView);
    for (const preset of presets) preset.addEventListener('click', () => {
      slider.value = preset.dataset.foldHeight;
      update(true);
    });
    // Only one live result at a time. Slider changes have native value announcements.
    proof.classList.add('has-resize');
    resize.hidden = false;
    return { update, initial: shared?.layout };
  }

  function readHistoryView(slider) {
    const navigation = window.performance?.getEntriesByType?.('navigation')?.[0];
    if (navigation?.type !== 'back_forward') return;
    const view = window.history?.state?.aowLaptopComparison;
    if (!view || !['before', 'after'].includes(view.layout) || !Number.isInteger(view.height) ||
        view.height < Number(slider.min) || view.height > Number(slider.max)) return;
    return view;
  }

  function readSharedView(slider) {
    if (window.location.hash !== '#short-laptop-proof') return;
    const options = new URLSearchParams(window.location.search);
    const layouts = options.getAll('layout'), heights = options.getAll('height');
    if (layouts.length !== 1 || heights.length !== 1 || !['before', 'after'].includes(layouts[0]) ||
        !/^[0-9]{3}$/.test(heights[0])) return;
    const height = Number(heights[0]);
    if (height < Number(slider.min) || height > Number(slider.max)) return;
    return { layout: layouts[0], height };
  }

  function setupViewShare(proof) {
    const widget = proof.querySelector('[data-fold-share]');
    if (!widget) return;
    const button = widget.querySelector('[data-fold-share-copy]');
    const status = widget.querySelector('[data-fold-share-status]');
    const fallback = widget.querySelector('[data-fold-share-fallback]');
    const field = widget.querySelector('[data-fold-share-url]');
    if (!button || !status || !fallback || !field?.readOnly) return;
    const url = new URL('https://anobviousway.com/portfolio/#short-laptop-proof');
    let operation = 0;
    button.addEventListener('click', async () => {
      const current = ++operation;
      const focused = document.activeElement === button;
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(field.value);
        if (current !== operation) return;
        if (document.activeElement !== field) fallback.hidden = true;
        status.textContent = 'Layout link copied.';
      } catch {
        if (current !== operation) return;
        fallback.hidden = false;
        if (focused && document.activeElement === button) {
          field.focus();
          field.select();
          status.textContent = 'Copy the selected layout link.';
        } else {
          status.textContent = 'Select and copy the layout link below.';
        }
      }
    });
    widget.hidden = false;
    return (layout, height) => {
      url.searchParams.set('layout', layout);
      url.searchParams.set('height', String(height));
      if (field.value === url.href) return;
      operation++;
      field.value = url.href;
      status.textContent = '';
    };
  }
})();

(() => {
  'use strict';

  const proof = document.querySelector('[data-phone-proof]');
  if (!proof) return;
  const controls = proof.querySelector('[data-phone-controls]');
  const status = proof.querySelector('[data-phone-status]');
  const sizes = [...proof.querySelectorAll('[data-phone-size]')];
  const buttons = [...(controls?.querySelectorAll('[data-phone-select]') || [])];
  if (!status || sizes.length < 2 || buttons.length !== sizes.length ||
      new Set(buttons.map(button => button.dataset.phoneSelect)).size !== sizes.length ||
      buttons.some(button => !sizes.some(size => size.id === button.getAttribute('aria-controls') &&
        size.dataset.phoneSize === button.dataset.phoneSelect))) return;
  function select(width, announce = false) {
    const chosen = sizes.find(size => size.dataset.phoneSize === width);
    if (!chosen || (announce && !chosen.hidden)) return;
    for (const size of sizes) size.hidden = size !== chosen;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.phoneSelect === width));
    if (announce) status.textContent = `${width} by ${chosen.dataset.phoneHeight} pixels. Before: ${chosen.dataset.phoneBefore} of 48 pixels visible. After: whole button visible.`;
  }
  function linkedComparison() {
    const hash = window.location.hash;
    const chosen = sizes.find(size => hash === '#' + size.id);
    if (!chosen) return false;
    select(chosen.dataset.phoneSize);
    if (!proof.closest('dialog[open]')) {
      window.requestAnimationFrame(() => {
        if (window.location.hash !== hash || chosen.hidden || !chosen.getClientRects().length) return;
        chosen.scrollIntoView({ block: 'start', behavior: 'instant' });
        chosen.focus({ preventScroll: true });
      });
    }
    return true;
  }
  const navigation = window.performance?.getEntriesByType?.('navigation')?.[0];
  const savedWidth = navigation?.type === 'back_forward' ? window.history?.state?.aowPhoneComparison : null;
  // An exact share link still starts on its encoded width on a fresh visit.
  // Back instead restores the size the visitor actually left on this entry.
  if (sizes.some(size => size.dataset.phoneSize === savedWidth)) select(savedWidth);
  else if (!linkedComparison()) select('390');
  window.addEventListener('hashchange', linkedComparison);
  for (const button of buttons) button.addEventListener('click', () => {
    const width = button.dataset.phoneSelect;
    select(width, true);
    const history = window.history;
    if (!history || history.state?.aowPhoneComparison === width) return;
    try {
      history.replaceState({ ...history.state, aowPhoneComparison: width }, '');
    } catch { /* Keep working when history writes are unavailable. */ }
  });
  controls.hidden = false;
})();

(() => {
  'use strict';

  const demos = [
    ['support', '/assets/support-puzzle.js?v=2', '[data-support-interactive]', '[data-support-case]'],
    ['report', '/assets/report-demo.js?v=7', '[data-report-controls]', '[data-report-run]']
  ];
  for (const [kind, source, readySelector, firstControl] of demos) {
    const loader = document.querySelector('[data-lab-loader="' + kind + '"]');
    const lab = loader?.closest('details[data-portfolio-lab]');
    if (!lab) continue;
    const status = loader.querySelector('[data-lab-load-status]');
    const retry = loader.querySelector('[data-lab-retry]');
    const ready = lab.querySelector(readySelector);
    if (!status || !retry || !ready) continue;
    let state = 'idle';

    function start() {
      if (!lab.open || state === 'loading' || state === 'ready') return;
      state = 'loading';
      loader.hidden = false;
      if (!retry.hidden) retry.setAttribute('aria-disabled', 'true');
      status.textContent = 'Loading the interactive demo…';
      const script = document.createElement('script');
      script.src = source;
      function failed() {
        script.remove();
        state = 'failed';
        status.textContent = 'The interactive demo could not load. The written example and service links still work.';
        retry.removeAttribute('aria-disabled');
        retry.hidden = false;
      }
      script.addEventListener('error', failed, { once: true });
      script.addEventListener('load', () => {
        if (ready.hidden) return failed();
        state = 'ready';
        if (document.activeElement === retry) lab.querySelector(firstControl)?.focus();
        status.textContent = 'Interactive demo ready.';
        retry.hidden = true;
      }, { once: true });
      document.head.append(script);
    }
    lab.addEventListener('toggle', () => {
      if (lab.open && state === 'idle') start();
    });
    retry.addEventListener('click', start);
    if (lab.open) start();
  }
})();

(() => {
  'use strict';

  const opener = document.querySelector('[data-quick-find]');
  if (!opener) return;
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;

  // Path, label, helpful action, and aliases. All destinations are static site links.
  const pages = [
    ['/services/#all-services', 'Services and starting prices', 'Compare services, starting prices and quote options.', 'service finder options compare services prices pricing cost rates'],
    ['/services/#tech-support', 'Tech support and diagnostic prices', 'Get help with devices, Windows, Wi-Fi or setup.', 'computer laptop pc fix repair troubleshooting internet wifi wireless network connection hardware remote access keeps dropping disconnecting unreliable diagnostic diagnostics cost price prices pricing rates'],
    ['/services/#web-development', 'Website development and starting prices', 'Build or improve a small-business site.', 'website websites web design create new landing page mobile small business business site navigation redesign price pricing cost'],
    ['/services/#workflow-automation', 'Workflow automation and starting prices', 'Cut repetitive steps from a report or spreadsheet.', 'automate automated script task data processing spreadsheet excel csv recurring report repeat manual cleanup clean fix weekly cost price prices pricing rates'],
    ['/contact/#quote-choices', 'Request a quote', 'Choose a quote template or start with Not sure yet.', 'quotes email draft'],
    ['/contact/#quote-support', 'Start a tech support quote', 'Use an email draft or copy the webmail template.', 'support computer repair quote cost price wifi windows email help estimate keeps dropping disconnecting unreliable diagnostic diagnostics'],
    ['/contact/#quote-web', 'Start a website quote', 'Use an email draft or copy the webmail template.', 'web design website websites site small business quote cost price mobile email contact estimate new'],
    ['/contact/#quote-automation', 'Start an automation quote', 'Use an email draft or copy the webmail template.', 'workflow automation report spreadsheet data quote price cost email estimate cleanup clean weekly recurring'],
    ['/contact/#preflight-title', 'Prepare a quote request', 'Gather the right details before you reach out.', 'start contact intake preflight scope brief question estimate prepare checklist'],
    ['/portfolio/#report-demo-title', 'Report repair challenge', 'Optional demo: see how a report flags bad rows.', 'demo game interactive play challenge lab repair automation spreadsheet data workflow fix errors'],
    ['/portfolio/#support-puzzle', 'Dropping call puzzle', 'Optional demo: see how we narrow down a Wi-Fi problem.', 'tech support wifi repair demo game lab interactive troubleshooting diagnosis internet network video call team meeting'],
    ['/portfolio/#featured-project', 'Website case study', 'See how AOW replaced a dead-end contact form.', 'portfolio work examples project sample before after site design contact quote flow'],
    ['/about/#how-we-work', 'How AOW works', 'See how we scope and hand off small projects.', 'about team process delivery project support approach'],
    ['/contact/', 'Contact AOW', 'Find ways to start a conversation or request a quote.', 'mail email contact get in touch ask message'],
    ['/portfolio/', 'Explore the portfolio', 'Start with AOW’s live website case study; demos are optional.', 'projects previous work fun demo samples interactive'],
    ['/', 'AOW homepage', 'Return to the main site.', 'home homepage start bios mission control landing page'],
    ['/contact/#quote-general', 'Describe your project', 'Start a general draft if you’re not sure which service fits.', 'general project email draft']
  ];

  // Only match these whole questions or named tools. An unrelated qualification should not
  // route someone to a generic answer, and terse service searches retain their ranking.
  const guidance = [
    [new Set([
      'customers can t find my quote button', 'customers cannot find my quote button',
      'customers can t request a quote on my website', 'customers cannot request a quote on my website',
      'make my quote button easier to find', 'my website is hard to use on a phone',
      'my website is hard to use on mobile', 'fix my website on mobile', 'fix my mobile website',
      'customers call instead of using my website', 'existing website improvements',
      'customers can t find my contact button', 'customers cannot find my contact button', 'fix one page on my site', 'my old site is broken'
    ]), { url: '/services/#web-development', title: 'Improve a website you already have',
      description: 'Start with the page where customers get stuck. See scope, starting price and how to ask for a quote.' }],
    [new Set([
      'who owns my website after launch', 'who owns my website', 'who owns my domain',
      'who pays for hosting', 'what should i ask before approving a website quote', 'website ownership',
      'what to confirm about ownership and hosting', 'i already have a domain',
      'can i keep my domain', 'can i keep my domain name', 'can i use my existing domain',
      'can i update my website myself', 'can i edit the site myself', 'can i edit my website myself',
      'what will i be able to edit', 'are there monthly fees', 'are there monthly website fees',
      'what website costs are recurring', 'can i keep my current website address', 'will i be able to edit my site myself',
      'what do i own when the website is finished'
    ]), { url: '/services/#website-quote-check', title: 'Before you approve a website quote',
      description: 'Know what to ask about keeping your domain, what you can edit, and which bills recur.' }],
    [new Set([
      'quote button below the fold', 'quote button on laptop', 'quote button layout',
      'see the layout change', 'see a website layout before and after'
    ]), { url: '/portfolio/#short-laptop-proof', title: 'See the quote button layout before and after',
      description: 'See how AOW made the whole quote button visible on a short laptop screen.' }],
    [new Set([
      'compare phone layouts', 'see the phone quote button before and after', 'phone quote button before and after',
      'phone layout before and after', 'mobile layout before and after', 'mobile website case study',
      'phone website case study', 'mobile quote button example', 'phone quote button example',
      'the whole quote button fits on a short phone screen', 'copy link to this phone comparison'
    ]), { url: '/portfolio/#short-phone-proof', title: 'Compare phone layouts',
      description: 'Switch between four measured phone sizes to see how much of the quote button fit before and after.' }],
    [new Set(['show a comparison for a sideways phone', 'landscape phone quote button', 'landscape phone comparison']),
      { url: '/portfolio/#phone-proof-844', title: 'See the sideways phone comparison',
        description: 'Open the measured 844 × 390 before-and-after result.' }],
    [new Set([
      'my wifi keeps dropping on calls', 'wifi keeps dropping on calls',
      'my wifi keeps dropping during video calls', 'wifi keeps dropping during video calls',
      'my wifi keeps disconnecting during video calls', 'wifi keeps disconnecting during video calls',
      'video calls keep freezing', 'my video calls keep freezing', 'unstable video calls',
      'my laptop drops video calls when i move rooms', 'diagnose wifi', 'diagnose my wifi'
    ]), { url: '/services/#tech-support', title: 'Get help with Wi-Fi or video calls',
      description: 'See what a tech support diagnostic covers, what it costs and how to request a quote.' }],
    [new Set(['broken link recovery', 'missing page recovery', 'try missing page recovery']),
      { url: '/portfolio/#recovery-proof', title: 'Try missing-page recovery',
        description: 'See how a visitor can get back to Services or the quote chooser after an outdated link.' }],
    [new Set([
      'i spend too much time on weekly reports', 'i spend too much time on my weekly report',
      'weekly reports take too much time', 'my weekly report takes too long',
      'i rebuild the same spreadsheet every week', 'i rebuild the same report every week',
      'how much time do i spend on weekly reports', 'how much time do i spend on my weekly report'
    ]), { url: '/services/#workflow-time', title: 'Estimate time spent on repeat reports',
      description: 'Enter minutes per run and how often you repeat it. See time spent today, not projected savings.' }],
    [new Set([
      'can you automate my weekly reports', 'can you automate my weekly report',
      'can you automate my monthly reports', 'can you automate my monthly report',
      'i want to automate my weekly reports', 'i want to automate my weekly report',
      'can you automate a spreadsheet i use every week', 'i have to make the same spreadsheet every monday',
      'copy rows from one sheet into another every week'
    ]), { url: '/services/#workflow-automation', title: 'Automate a repeat report or spreadsheet',
      description: 'See what AOW can help with, what it costs to start, and how to request a quote.' }],
    [new Set(['workload calculator', 'workflow estimate', 'workflow time estimate', 'estimate time spent on a task', 'how much time does that task take']),
      { url: '/services/#workflow-time', title: 'Estimate time spent on a task', description: 'Calculate current weekly or monthly workload, not projected savings.' }],
    [new Set(['copy workload summary', 'copy the workload summary']),
      { url: '/services/#workflow-time', title: 'Copy workload summary',
        description: 'Calculate your current workload first, then copy a plain-text summary.' }],
    [new Set(['carry this summary to a quote', 'carry workload summary to a quote']),
      { url: '/services/#workflow-time', title: 'Carry this summary to a quote',
        description: 'Calculate your current workload first, then choose whether to add the summary to an automation quote draft.' }],
    [new Set(['worked report', 'worked report before and after', 'see the worked report before and after',
      'report before and after', 'compare a sample report before and after', 'compare known totals', 'fictional repair results', 'copy link to the worked report', 'link to the worked report']),
      { url: '/portfolio/#worked-report', title: 'See the worked report: before and after',
        description: 'See the sample results and the decisions behind them without running the demo.' }],
    [new Set(['do you have any real examples of your work']),
      { url: '/portfolio/#featured-project', title: 'See AOW’s real website case study',
        description: 'Start with AOW’s own live website. The two fictional practice demos are separate.' }],
    [new Set(['quote walkthrough', 'live quote walkthrough', 'try the quote flow yourself', 'try a real website check', 'live quote chooser', 'try the live quote chooser']),
      { url: '/portfolio/#live-quote-proof', title: 'Try the quote flow yourself', description: 'Start the live walkthrough without opening email or sending anything.' }],
    [new Set(['try the sample wifi diagnostic', 'sample wifi diagnostic']),
      { url: '/portfolio/#support-puzzle', title: 'Try the sample Wi-Fi diagnostic', description: 'Follow a fictional Wi-Fi case to see how observations point to the next diagnostic step.' }],
    [new Set(['check the result', 'know how to check the result', 'before calling the work done', 'example checks by service',
      'how do i test the result', 'how do i check if my repair worked', 'how do i test my new website']),
      { url: '/about/#handoff-check', title: 'Know how to check the result', description: 'See practical handoff checks for tech support, websites and workflow automation.' }],
    [new Set(['view worksheet text', 'view handoff worksheet text']),
      { url: '/about/#handoff-check', title: 'View worksheet text', description: 'Open the handoff checklist, then show a selectable text copy.' }],
    [new Set(['project handoff', 'project handoff checklist', 'what a project handoff includes', 'what does a project handoff include', 'see what a project handoff includes']),
      { url: '/about/#handoff-check', title: 'What a project handoff includes', description: 'See what to check before calling the work finished.' }],
    [new Set(['handoff worksheet', 'project handoff worksheet', 'download worksheet',
      'download handoff worksheet', 'download project handoff worksheet']),
      { url: '/about/#handoff-check', title: 'Download the project handoff worksheet',
        description: 'Check off the steps you tried, then download a text copy with room for test notes.' }],
    [new Set(['copy link to this layout view', 'link to this layout view', 'copy layout comparison link',
      'share the portfolio before and after', 'share this layout view']),
      { url: '/portfolio/#short-laptop-proof', title: 'Share the before-and-after layout',
        description: 'Choose a layout and height, then copy a link that opens that exact view.' }],
    [new Set(['build a draft here', 'build draft', 'build a short quote draft', 'private quote builder',
      'quote draft builder', 'build a quote draft', 'does building a draft send it']),
      { url: '/contact/#quote-compose-title', title: 'Build a short quote draft',
        description: 'Write and preview your request without sending anything.' }],
    [new Set(['use this written draft in webmail', 'copy my written draft into webmail', 'written quote draft webmail']),
      { url: '/contact/#quote-compose-title', title: 'Use a written quote draft in webmail',
        description: 'Build a draft first, then open its webmail options to copy each field separately.' }],
    [new Set(['build a website draft here', 'build a website quote draft']),
      { url: '/contact/#quote-web', title: 'Build a website quote draft',
        description: 'Open the website quote card, then build a draft with Web development selected.' }],
    [new Set(['build a tech support draft here', 'build a tech support quote draft']),
      { url: '/contact/#quote-support', title: 'Build a tech support quote draft',
        description: 'Open the support quote card, then build a draft with Tech support selected.' }],
    [new Set(['build an automation draft here', 'build an automation quote draft']),
      { url: '/contact/#quote-automation', title: 'Build an automation quote draft',
        description: 'Open the automation quote card, then build a draft with Workflow automation selected.' }],
    [new Set(['diagnostic scope', 'diagnostic vs repair', 'diagnostic versus repair', 'what does a diagnostic cover', 'what does the diagnostic cover', 'what is included in a diagnostic', 'what s included in a diagnostic', 'what s included in the 49 diagnostic', 'what does the 49 diagnostic cover', 'is 49 the repair price']),
      { url: '/services/#tech-support', title: 'What a tech support diagnostic covers', description: 'See what the diagnostic includes and why it is not a fixed repair price.' }],
    [new Set(['does requesting a quote book a diagnostic', 'does a quote book a diagnostic', 'does requesting a quote approve a repair', 'does a tech support quote book a diagnostic']),
      { url: '/contact/#quote-support', title: 'Requesting a tech support quote', description: 'An email request doesn’t book a diagnostic or approve repair work.' }],
    [new Set(['service finder', 'find my service', 'find your service', 'which service fits', 'which service do i need', 'what service do i need', 'not sure which service fits', 'help me choose a service', 'i don t know what service i need', 'i dont know what service i need']),
      { url: '/services/#service-finder', title: 'Find your service', description: 'Pick a goal and see the best place to start.' }],
    [new Set(['what to include', 'what should i include', 'what should i include in a quote request', 'what should i put in my email', 'what do i include in my email', 'what to include in my email', 'what to include in a quote request', 'what information do you need for a quote', 'what do you need for a quote', 'what should i send for a quote']),
      { url: '/contact/#preflight-title', title: 'What to include in a quote request', description: 'See which project details help and what to leave out.' }],
    [new Set(['what happens after i email', 'what happens after i email you', 'what happens after i send an email', 'what happens after i request a quote', 'what happens after requesting a quote', 'what happens next', 'what to expect after emailing', 'what to expect after requesting a quote']),
      { url: '/contact/#after-email', title: 'What happens after I email?', description: 'See how AOW follows up and when you decide whether to proceed.' }],
    [new Set(['webmail', 'use webmail', 'no email app', 'email app did not open', 'email app didn t open', 'email app doesn t open', 'no email app use webmail', 'how do i use webmail', 'copy a quote template', 'copy quote template']),
      { url: '/contact/#webmail-general', title: 'Use webmail for a quote', description: 'Copy the recipient, subject and message without opening an email app.' }],
    [new Set(['email address', 'contact email address', 'aow email address', 'copy email address', 'what is your email address', 'what is the aow email address', 'where do i send my email']),
      { url: '/contact/#contact-email', title: 'AOW email address', description: 'View or copy the address without opening an email app.' }]
  ];

  const noise = new Set(['a', 'an', 'and', 'can', 'do', 'does', 'for', 'get', 'how', 'i', 'in', 'is', 'much', 'my', 'need', 'of', 'on', 'please', 'the', 'to', 'with']);
  const tokenize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\bwi[\s\u2010-\u2015-]?fi\b/g, 'wifi').match(/[a-z0-9]+/g) || [];
  const searchIndex = pages.map(([url, title, description, aliases]) => {
    const otherWords = tokenize(description + ' ' + aliases);
    return { url, title, description, titleWords: tokenize(title), otherWords,
      unqualifiedWords: otherWords.filter(word => word !== 'disconnecting') };
  });
  const featured = [0, 1, 2, 3, 13].map(index => searchIndex[index]);
  const connectionTopics = new Set(['wifi', 'wireless', 'network', 'internet', 'computer', 'laptop', 'pc', 'windows']);
  const demoPaths = new Set(['/portfolio/#report-demo-title', '/portfolio/#support-puzzle']);

  function near(term, word) {
    if (term.length < 5 || Math.abs(term.length - word.length) > 1) return false;
    // Match a single insertion, deletion, substitution or adjacent transposition.
    let from = 0;
    while (from < term.length && term[from] === word[from]) from++;
    if (term.length < word.length) return term.slice(from) === word.slice(from + 1);
    if (term.length > word.length) return term.slice(from + 1) === word.slice(from);
    if (term.slice(from + 1) === word.slice(from + 1)) return true;
    return term[from] === word[from + 1] && term[from + 1] === word[from]
      && term.slice(from + 2) === word.slice(from + 2);
  }

  function wordScore(term, candidates, points) {
    if (candidates.includes(term)) return points;
    if (term.length >= 2 && candidates.some(word => word.startsWith(term))) return points - 1;
    if (candidates.some(word => near(term, word))) return 1;
    return 0;
  }

  const queryTerms = query => [...new Set(tokenize(query).filter(word => !noise.has(word)))];

  // Recognize the destination even when a visitor omits “quote” or types the words in
  // a different order. Exact topic sets avoid routing mixed requests or ignoring exclusions.
  const webmailTopics = [
    [new Set(['web', 'web design', 'web development', 'website', 'website design', 'website development']), 'web', 'Website'],
    [new Set(['support', 'tech support', 'computer repair', 'wifi support']), 'support', 'Tech support'],
    [new Set(['automation', 'workflow automation', 'spreadsheet automation']), 'automation', 'Automation']
  ].map(([topics, id, label]) => [topics, {
    url: '/contact/#webmail-' + id,
    title: label + ' quote for webmail',
    description: 'Copy the ' + label.toLowerCase() + ' quote template into your email.'
  }]);
  const templateWords = new Set(['webmail', 'quote', 'template', 'copy', 'use']);
  const matchesWebmailTopic = (topics, words) => [...topics].some(topic => {
    const expected = topic.split(' ');
    return expected.length === words.length && expected.every(word => words.includes(word));
  });

  function serviceWebmail(terms) {
    if (!terms.includes('webmail') && !['copy', 'quote', 'template'].every(word => terms.includes(word))) return null;
    const topic = terms.filter(word => !templateWords.has(word));
    // “or” isn't noise; “and” is, so mixed topics still cannot match a single service.
    return webmailTopics.find(([topics]) => matchesWebmailTopic(topics, topic))?.[1] || null;
  }

  // Strip only recognized opening phrases, not unmatched words within a request.
  // Keep "cost" in the pricing wrapper and leave all exclusions in the topic.
  const spokenOpeners = [
    [/^how much does it cost to\s+/, 'cost '],
    [/^how much would\s+/, ''],
    [/^what does\s+/, ''],
    [/^can (?:you|someone) help(?: me)? with\s+/, ''],
    [/^(?:can you )?clean up\s+/, 'clean '],
    [/^i need someone to\s+/, '']
  ];

  const queryLimit = 80;
  const querySegments = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function exceedsQueryLimit(value) {
    let count = 0;
    for (const segment of querySegments ? querySegments.segment(value) : value) {
      if (++count > queryLimit) return true;
    }
    return false;
  }

  function search(query) {
    // A result for a shortened prefix can omit the words that change the request.
    if (exceedsQueryLimit(query)) return [];
    const phrase = tokenize(query).join(' ');
    const answer = guidance.find(([phrases]) => phrases.has(phrase));
    if (answer) return [answer[1]];
    const terms = queryTerms(query);
    if (!terms.length) return null;
    const webmail = serviceWebmail(terms);
    if (webmail) return [webmail];
    const exact = rank(terms);
    if (exact.length) return exact;
    const spoken = query.toLowerCase().replace(/’/g, "'").trim();
    if (/\b(?:not|no|never|without|except|excluding|avoid|rather|instead)\b|\bnor\b|n't\b/.test(spoken)) return [];
    const opener = spokenOpeners.find(([pattern]) => pattern.test(spoken));
    if (!opener) return [];
    const topic = queryTerms(spoken.replace(opener[0], opener[1]));
    return topic.length ? rank(topic) : [];
  }

  function rank(terms) {
    if (!terms.length) return null;
    // Put service information ahead of optional demos unless the visitor asks for a demo.
    const buying = terms.some(term => ['quote', 'pricing', 'price', 'prices', 'cost', 'estimate'].includes(term));
    const demoIntent = !buying && (terms.some(term => ['demo', 'game', 'puzzle', 'lab', 'challenge', 'interactive'].includes(term))
      || (terms.includes('dropping') && terms.includes('call'))
      || (terms.includes('report') && terms.includes('repair')));
    const priority = match => demoPaths.has(match.item.url) === demoIntent ? 1 : 0;
    // A disconnection alone doesn't establish that the visitor means a supported device or connection.
    const connectionTopic = terms.some(term => connectionTopics.has(term));
    return searchIndex.map(item => {
      const aliases = connectionTopic ? item.otherWords : item.unqualifiedWords;
      const scores = terms.map(term => Math.max(wordScore(term, item.titleWords, 8), wordScore(term, aliases, 4)));
      return { item, weight: scores.every(score => score > 0) ? scores.reduce((sum, score) => sum + score, 0) : 0 };
    }).filter(match => match.weight > 0).sort((a, b) => priority(b) - priority(a) || b.weight - a.weight).slice(0, 7).map(match => match.item);
  }

  function make(tag, cls, content) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content) el.textContent = content;
    return el;
  }

  dialog.id = 'quick-find';
  dialog.className = 'quick-find-panel';
  dialog.setAttribute('aria-labelledby', 'quick-find-title');
  const header = make('div', 'quick-find-header');
  const title = make('h2', '', 'Quick Find');
  title.id = 'quick-find-title';
  const close = make('button', 'quick-find-close', 'Close');
  close.type = 'button';
  header.append(title, close);
  const label = make('label', '', 'Search AOW');
  label.htmlFor = 'quick-find-input';
  const input = make('input', 'quick-find-input');
  input.id = 'quick-find-input';
  input.type = 'search';
  input.enterKeyHint = 'go';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = 'Try “Wi-Fi”, “website quote”, or “pricing”';
  input.setAttribute('aria-describedby', 'quick-find-hint');
  input.setAttribute('aria-errormessage', 'quick-find-status');
  const hint = make('p', 'quick-find-hint', `Use up to ${queryLimit} characters. Press Enter for a single match, or Tab to browse. Search text stays on this page.`);
  hint.id = 'quick-find-hint';
  const status = make('p', 'quick-find-status');
  status.id = 'quick-find-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  const list = make('ul', 'quick-find-results');
  list.setAttribute('aria-label', 'Matching page links');
  const empty = make('p', 'quick-find-empty');
  const recovery = make('ul', 'quick-find-results');
  recovery.setAttribute('aria-label', 'Browse instead');
  recovery.hidden = true;
  for (const [url, title] of [
    ['/services/#all-services', 'Compare all services'],
    ['/contact/#quote-general', 'Describe your project']
  ]) {
    const li = make('li');
    const link = make('a', '', title);
    link.href = url;
    li.append(link);
    recovery.append(li);
  }
  const clear = make('button', 'quick-find-utility', 'Clear search');
  clear.type = 'button';
  const examples = make('div', 'quick-find-examples');
  examples.setAttribute('role', 'group');
  examples.setAttribute('aria-label', 'Try an example search');
  examples.append(make('span', 'small', 'Try an example:'));
  for (const text of ['Wi-Fi keeps dropping', 'Fix my website on mobile', 'Workload calculator']) {
    const chip = make('button', 'quick-find-utility', text);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      input.value = text;
      render();
      input.focus({ preventScroll: true });
    });
    examples.append(chip);
  }
  dialog.append(header, label, input, clear, hint, examples, status, list, empty, recovery);
  document.body.append(dialog);
  opener.hidden = false;

  let singleResult = null;

  function render() {
    const value = input.value;
    const query = value.trim();
    const tooLong = exceedsQueryLimit(value);
    if (tooLong) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    clear.hidden = !input.value;
    examples.hidden = !!query;
    const matches = tooLong ? [] : search(query);
    const results = tooLong ? [] : !query || matches === null ? featured : matches;
    singleResult = null;
    const links = results.map(({url, title, description}) => {
      const li = make('li');
      const a = make('a');
      a.href = url;
      a.append(make('strong', '', title), make('span', '', description));
      li.append(a);
      if (query && matches?.length === 1) singleResult = a;
      return li;
    });
    list.replaceChildren(...links);
    list.hidden = links.length === 0;
    empty.hidden = tooLong || links.length !== 0;
    recovery.hidden = !tooLong && (!query || matches === null || matches.length !== 0);
    empty.textContent = links.length ? '' : 'Try a short topic such as “website”, “tech support”, “quote”, or “demo”.';
    status.textContent = tooLong ? `Search is too long. Keep one topic, up to ${queryLimit} characters.`
      : !query ? 'Popular starting points' : matches === null ? 'Enter a topic to search'
      : matches.length === 1 ? '1 result' : matches.length ? matches.length + ' results' : 'No matches';
  }

  // Fixed dialog geometry normally follows the layout viewport, not the area
  // left visible by pinch zoom or an on-screen keyboard.
  const viewport = window.visualViewport;
  let viewportFrame = null;
  function fitVisibleViewport() {
    viewportFrame = null;
    if (!dialog.open || !viewport || viewport.width <= 0 || viewport.height <= 0) return;
    const bounds = {
      'left': viewport.offsetLeft,
      'top': viewport.offsetTop,
      'right': Math.max(0, document.documentElement.clientWidth - viewport.offsetLeft - viewport.width),
      'bottom': Math.max(0, document.documentElement.clientHeight - viewport.offsetTop - viewport.height),
      'width': viewport.width,
      'height': viewport.height
    };
    for (const [edge, value] of Object.entries(bounds)) {
      dialog.style.setProperty('--find-visible-' + edge, value + 'px');
    }
  }
  function queueViewportFit() {
    if (viewportFrame === null) viewportFrame = requestAnimationFrame(fitVisibleViewport);
  }
  function watchViewport(listen) {
    if (!viewport) return;
    for (const type of ['resize', 'scroll']) {
      if (listen) viewport.addEventListener(type, queueViewportFit);
      else viewport.removeEventListener(type, queueViewportFit);
    }
    if (listen) fitVisibleViewport();
    else if (viewportFrame !== null) {
      cancelAnimationFrame(viewportFrame);
      viewportFrame = null;
    }
  }

  let navigating = false;
  opener.addEventListener('click', () => {
    if (dialog.open) return;
    navigating = false;
    input.value = '';
    render();
    dialog.showModal();
    watchViewport(true);
    input.focus();
  });
  close.addEventListener('click', () => dialog.close());
  clear.addEventListener('click', () => {
    input.value = '';
    render();
    input.focus({ preventScroll: true });
  });
  input.addEventListener('input', render);
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    // Normalize engines that use the first Escape to silently clear a populated search input.
    event.preventDefault();
    dialog.close();
  });
  input.addEventListener('keydown', event => {
    if (!dialog.open || !singleResult || event.key !== 'Enter' ||
        event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    singleResult.click();
  });
  function closeOnNavigation(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('a[href]')) {
      navigating = true;
      dialog.close();
    }
  }
  list.addEventListener('click', closeOnNavigation);
  recovery.addEventListener('click', closeOnNavigation);
  // Native Escape dispatches close too; never override the browser's keyboard shortcuts.
  dialog.addEventListener('close', () => {
    watchViewport(false);
    input.value = '';
    singleResult = null;
    if (!navigating) opener.focus({ preventScroll: true });
  });
})();

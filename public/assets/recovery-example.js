(() => {
  'use strict';
  if (!/^\/portfolio\/old-quote-demo\/?$/.test(location.pathname)) return;
  const demo = document.querySelector('[data-recovery-demo]');
  if (demo) demo.hidden = false;
})();

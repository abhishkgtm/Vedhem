// Dashboard-only setup. Shared theme switching lives in loading.js.
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('script.js').catch(() => {}));
})();

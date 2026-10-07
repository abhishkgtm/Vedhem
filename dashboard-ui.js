// Dashboard-only interactions. No marketing pointer effects or page snapshots.
(() => {
  const root = document.documentElement;
  document.querySelector('.theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('vedhem-theme', root.dataset.theme); } catch {}
  });
  addEventListener('storage', e => { if (e.key === 'vedhem-theme') root.dataset.theme = e.newValue === 'dark' ? 'dark' : 'light'; });
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('script.js').catch(() => {}));
})();

// Apply the saved theme before Studio paints. Interactions live in /loading.js.
(() => {
 try { document.documentElement.dataset.theme = localStorage.getItem('vedhem-theme') === 'dark' ? 'dark' : 'light'; }
 catch { document.documentElement.dataset.theme = 'light'; }
})();

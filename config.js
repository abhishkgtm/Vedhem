// Override before loading for a custom deployment. Local development uses the local API.
window.vedhemConfig = Object.freeze({
  apiBase: window.VEDHEM_API_BASE || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:3001' : 'https://backend-vedhem.vercel.app')
});

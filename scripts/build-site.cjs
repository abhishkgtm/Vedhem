// Produce the static output Vercel deploys, with the same URLs used in development.
const fs = require('node:fs'), path = require('node:path');
require('./build-dashboard.cjs');

const root = path.resolve(__dirname, '..'), output = path.join(root, 'public');
const assets = [
  ...fs.readdirSync(root).filter(name => name.endsWith('.html')),
  'style.css', 'studio-promo.css', 'dark-theme.css', 'auth.css', 'legal.css', 'onboarding.css', 'dashboard-app.css',
  'loading.js', 'loading.css', 'script.js', 'session.js', 'config.js', 'auth.js', 'onboarding.js', 'dashboard-app.js',
  'favicon.png', 'founder.jpg', 'vendor', 'studio'
];

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const name of assets) fs.cpSync(path.join(root, name), path.join(output, name), { recursive: true });
const { checkSiteCopy } = require('./check-site-copy.cjs');
checkSiteCopy(output, { skipStudio: true });
console.log('Static site ready in public/');

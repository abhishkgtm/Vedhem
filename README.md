# Vedhem

A static creator workspace at vedhem.com. Serve the checkout with a static HTTP server; the generated dashboard bundles are checked in for static deployment.

## Development

Use Node 24.5+ and Python 3 in the cloud environment. Run `npm ci` for browser-test dependencies, then run `npm run build` after editing dashboard sources. The build combines local dashboard scripts and styles into `dashboard-app.js` and `dashboard-app.css`; commit the updated bundles with their sources. Then:

1. In this repository: `python3 -m http.server 8000 --bind 127.0.0.1`.
2. In Backend-Vedhem: `npm ci`, then `NODE_USE_ENV_PROXY=1 PORT=3001 npm start`. Set the YouTube Data API v3 key securely in that service's environment.

`config.js` selects the local API on loopback hosts and the production Vercel API elsewhere. To use another deployment, set `window.VEDHEM_API_BASE` before loading config.js. Never put a YouTube API key or Supabase service-role key in frontend code.

## Data and product behavior

- Overview and Analytics refresh current public YouTube totals and the latest 25 public uploads every minute while the tab is active. Upstream data may be cached for one minute. Counts are cumulative; they are not daily views or historical growth. Missing/hidden counts stay unavailable.
- Planner starts empty. Add, edit, search, date, move and delete posts. Calendar supports any month and shows a selected-day agenda. Dates are planning reminders; Vedhem does not automatically publish.
- Content map combines recent YouTube uploads and posts you manually mark published. Other platforms can be planned but are not connected for live metrics.
- Vedhem AI calls OpenAI or Grok directly using a key held only in the current tab, then lets you review and save the draft. Provider charges and browser access policies apply. Keys are not persisted.
- Account settings edit your profile, link/unlink a public channel, export the planner, retry sync, change theme, and log out. Account deletion requires the database RPC below.

The dashboard renders cached account data immediately and syncs in the background. Public channel metrics arrive separately. Connected accounts use their channel name and photo; unconnected accounts use their account profile. Sidebar scrolling remains accessible with its scrollbar hidden, and motion respects reduced-motion preferences.

The Supabase SDK is served locally from `vendor/supabase-2.45.4.js`, copied from the integrity-checked npm package; its MIT license is included in that directory.

## Enable account sync

Run `supabase/migrations/20261007_creator_workspace.sql` once in the existing project's Supabase SQL editor. It creates account-isolated storage with row-level security, size limits, revision-based conflict protection, and a caller-only account deletion RPC.

The browser uses the existing public Supabase configuration in session.js. A signed-in account is required; never add service-role credentials to the site. Without the migration, planner changes remain in browser storage for that account and the UI clearly shows **Device only**. Keep a planner export before clearing browser data. A conflicting account edit keeps the device copy instead of overwriting remote changes.

Deploy Backend-Vedhem before the frontend, keeping the existing Vercel `YOUTUBE_API_KEY` binding. The database migration is a separate step; a Git push does not apply SQL or configure deployment secrets.

## Validation

`npm test` exercises the actual pages and Supabase SDK in Chromium with deterministic HTTP fixtures, including mobile layouts, persistence, refresh failure behavior, onboarding and provider requests. It does not send real account or provider requests. Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to select Chromium, or install the Playwright browser with `npx playwright install chromium` when system Chromium is unavailable.

Live verification additionally needs the deployed API and an authenticated account with the migration installed. Public channel linking does not prove ownership or grant access to private analytics. Watch time, impressions, revenue and historical daily growth require a future YouTube OAuth integration.

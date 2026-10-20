# Vedhem

A static creator workspace at vedhem.com. Serve the checkout with a static HTTP server; the generated dashboard bundles are checked in for static deployment.

## Vercel deployment

`vercel.json` sets the framework to Other, runs `npm run build`, and deploys `public/`. The build generates the dashboard bundles, then copies the pages and their runtime assets into that directory. This fixes Vercel's “No Output Directory named public found” error. Generated deployment output is ignored by Git; application source remains in the repository root. Tests serve `public/` so they exercise the actual deployment output.

The build also checks first-party pages, scripts and styles for other social platform names and all-platform marketing claims. A violation stops deployment. YouTube is the site's only promoted social integration; custom creative briefs and plans remain supported without linking a channel.

Connect this frontend project to `abhishkgtm/Vedhem`, production branch `main`, with the repository root as its Root Directory. A successful push triggers a fresh deployment; redeploying an older commit will keep its older source.

## Development

Use Node 24.5+ and Python 3 in the cloud environment. Run `npm ci` for browser-test dependencies, then run `npm run build` after editing dashboard sources. The build combines local dashboard scripts and styles into `dashboard-app.js` and `dashboard-app.css`; commit the updated bundles and HTML with their sources. The build adds content hashes to asset URLs so cached dashboard code cannot mask interface updates. Then:

1. In this repository: `python3 -m http.server 8000 --bind 127.0.0.1 --directory public`.
2. In Backend-Vedhem: `npm ci`, then `NODE_USE_ENV_PROXY=1 PORT=3001 npm start`. Set the YouTube Data API v3 key securely in that service's environment.

`config.js` selects the local API on loopback hosts and the production Vercel API elsewhere. To use another deployment, set `window.VEDHEM_API_BASE` before loading config.js. Never put a YouTube API key or Supabase service-role key in frontend code.

## Data and product behavior

- Overview and Analytics refresh current public YouTube totals and the latest 25 public uploads every minute while the tab is active. Upstream data may be cached for one minute. Counts are cumulative; they are not daily views or historical growth. Most viewed uploads sorts the latest 25 public uploads by each video’s own exact view count, descending; it never uses channel totals for a video row. Missing/hidden counts stay unavailable.
- Planner starts empty, with board and list views, quick idea capture, date/status/priority filters, sorting and draggable status columns. Each post supports a format, priority, local date/time, an 8-task checklist, an 8,000-character brief and an HTTPS content/asset link. Duplicate a post or undo the most recent deletion during the current session. The editor protects unsaved changes and detects concurrent edits to the same post. Calendar supports any month, creation on a selected day and editing from the agenda. Dates are planning reminders; Vedhem does not automatically publish. Existing posts continue to work without a new database migration.
- Calendar automatically loads all public YouTube upload history when opened, shows the loaded count and date range, and can jump to the oldest loaded upload or any date. History loads in pages, stays in tab memory, and resets when the connected channel changes. If loading fails, loaded dates remain and retry continues from the failed page. Deploy the Backend-Vedhem `/api/uploads` endpoint before using this feature. Private, unlisted and deleted videos are excluded; Analytics continues to use only the recent-upload snapshot.
- Content map combines recent YouTube uploads and posts you manually mark published. The product supports YouTube only. Older planner entries remain available; saving one adapts it to the YouTube workspace and retains its original channel metadata for exports.
- Vedhem AI provides a chat interface with follow-up context, stop/retry controls, copying and an Add to planner action that opens a draft for review. Optional connection settings accept an OpenAI or Grok key. Conversations and keys stay in tab memory; messages go directly to the provider. Provider charges and browser access policies apply. Keys and conversations are not persisted.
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

# Vedhem

A static creator workspace at vedhem.com. Serve the checkout with a static HTTP server; the generated dashboard bundles are checked in for static deployment.

## Vercel deployment

`vercel.json` sets the framework to Other, runs `npm run build`, and deploys `public/`. The build generates the dashboard bundles, then copies the pages and their runtime assets into that directory. This fixes Vercel's “No Output Directory named public found” error. Generated deployment output is ignored by Git; application source remains in the repository root. Tests serve `public/` so they exercise the actual deployment output.

The build also checks first-party pages, scripts and styles for other social platform names and all-platform marketing claims. A violation stops deployment. YouTube is the site's only promoted social integration; custom creative briefs and plans remain supported without linking a channel.

Connect this frontend project to `abhishkgtm/Vedhem`, production branch `main`, with the repository root as its Root Directory. A successful push triggers a fresh deployment; redeploying an older commit will keep its older source.

## Development

Dark-mode colours are defined in `dark-theme.css` and shared by every public page and the dashboard bundle. The palette separates page, navigation, card, raised, inset and hover surfaces; edit those shared tokens to keep the site consistent. Light-mode styling and black/white text selection stay independent.

Use Node 24.5+ and Python 3 in the cloud environment. Run `npm ci` for browser-test dependencies, then run `npm run build` after editing dashboard sources. The build combines local dashboard scripts and styles into `dashboard-app.js` and `dashboard-app.css`; commit the updated bundles and HTML with their sources. The build adds content hashes to asset URLs so cached dashboard code cannot mask interface updates. Then:

1. In this repository: `python3 -m http.server 8000 --bind 127.0.0.1 --directory public`.
2. In Backend-Vedhem: `npm ci`, then `NODE_USE_ENV_PROXY=1 PORT=3001 npm start`. Set the YouTube Data API v3 key securely in that service's environment.

`config.js` selects the local API on loopback hosts and the production Vercel API elsewhere. To use another deployment, set `window.VEDHEM_API_BASE` before loading config.js. Never put a YouTube API key or Supabase service-role key in frontend code.

## Data and product behavior

- Overview and Analytics refresh current public YouTube totals and the latest 25 public uploads every minute while the tab is active. Upstream data may be cached for one minute. Counts are cumulative; they are not daily views or historical growth. Most viewed uploads sorts the latest 25 public uploads by each video’s own exact view count, descending; it never uses channel totals for a video row. Missing/hidden counts stay unavailable.
- Planner starts empty with a YouTube workflow: Ideas → In production → Scheduled → Published. Board and list cards show the next unfinished task and checklist progress; the focus card surfaces the earliest target date (including overdue plans) or an in-production video. Quick idea capture, search, stage/date/format/priority filters, sorting and drag-and-drop share the existing workspace. The editor separates Brief, Production and Publish, with audience, opening hook, thumbnail concept, an 8,000-character outline, up to 8 tasks (including a 6-step YouTube checklist), an HTTPS asset link and local date/time. Keyboard-accessible tabs, duplicate, undo delete, unsaved-change protection and concurrent-edit detection remain available. Existing plans and custom formats remain editable without a database migration. Dates are planning reminders; uploading and scheduling happen in YouTube Studio.
- Scripts opens to a searchable library with title, stage, speaking length and last-edited rows. Opening a script shows a dedicated writing page; brief, production notes, outline and speaking pace live in an optional Details panel. On phones, Details opens as its own view and closes back to the editor, and returning to All scripts preserves the search. The editor expands as you write, and the open script is restored on tab reload. Scripts is a dedicated writing workspace with blank, YouTube video, Short, tutorial and storytelling templates. Drafts include a creative brief, production notes, stages, pins, search, a heading outline, native text undo, find/replace, focus mode, spoken-word counts and adjustable speaking-time estimates. The rehearsal teleprompter excludes headings and bracketed visual cues, and offers manual start/pause, speed and text-size controls. Scripts autosave to account-scoped browser storage and sync in the background to the signed-in account. When two devices edit the same draft, the cloud version and a recovered copy of the local edit are both kept. TXT, Markdown and JSON exports remain available. Failed saves are visibly reported, concurrent tabs preserve the open version for recovery, and deletion has undo until the page closes. There is a 100-script limit and 100,000-character limit per script.
- Scripts connect to Planner through the video plan’s stable ID, which travels with the script. A plan can save its current brief and open or create its script; existing scripts can link from either screen. Titles, audience, hooks and outline seed new scripts without overwriting existing writing. Ready/recorded scripts complete matching script-writing tasks (or add one if the checklist has room), leaving other tasks unchanged. Unlinking and deleting a plan preserve script text; undoing a plan deletion restores its connection. Script copies and imported backups start unlinked.
- All dropdowns use Vedhem’s custom matte-glass combobox and listbox, including on mobile; hidden native selects only retain form values. Triggers keep 16px of space after the chevron. Menus support keyboard navigation, type-to-find, Escape, outside dismissal and selected-option checkmarks, and render above cards and dialogs with viewport-aware placement. Planner cards include direct Delete actions with a persistent undo notification.
- Calendar automatically loads all public YouTube upload history when opened, shows the loaded count and date range, and can jump to the oldest loaded upload or any date. History loads in pages, stays in tab memory, and resets when the connected channel changes. If loading fails, loaded dates remain and retry continues from the failed page. Deploy the Backend-Vedhem `/api/uploads` endpoint before using this feature. Private, unlisted and deleted videos are excluded; Analytics continues to use only the recent-upload snapshot.
- Content map combines recent YouTube uploads and posts you manually mark published. The product supports YouTube only. Older planner entries remain available; saving one adapts it to the YouTube workspace and retains its original channel metadata for exports.
- Vedhem AI is Pro-only and uses the authenticated backend. Settings includes Pricing & billing. Razorpay provides a ₹299 one-time 30-day pass; no automatic renewal. Paid AI has 100 submitted requests per UTC calendar month. Verified admin access for evoset7@gmail.com is seeded in the protected billing database. No provider or Razorpay secret is included in the browser.
- Account settings edit your profile, link/unlink a public channel, export the planner, retry sync, change theme, and log out. Account deletion requires the database RPC below.

The dashboard renders cached account data immediately and syncs in the background. Public channel metrics arrive separately. Connected accounts use their channel name and photo; unconnected accounts use their account profile. Sidebar scrolling remains accessible with its scrollbar hidden, and motion respects reduced-motion preferences.

The Supabase SDK is served locally from `vendor/supabase-2.45.4.js`, copied from the integrity-checked npm package; its MIT license is included in that directory.

## Enable account sync

For personal Script Sync, run `supabase/migrations/20261104_script_sync.sql` in the same Supabase project. The separate script library is restricted to its owner. Until the migration is active, the editor keeps saving on this device.

Run `supabase/migrations/20261007_creator_workspace.sql` once in the existing project's Supabase SQL editor. It creates account-isolated storage with row-level security, size limits, revision-based conflict protection, and a caller-only account deletion RPC.

The browser uses the existing public Supabase configuration in session.js. A signed-in account is required; never add service-role credentials to the site. Without the migration, planner changes remain in browser storage for that account and the UI clearly shows **Device only**. Keep a planner export before clearing browser data. A conflicting account edit keeps the device copy instead of overwriting remote changes.

Deploy Backend-Vedhem before the frontend, keeping the existing Vercel `YOUTUBE_API_KEY` binding. The database migration is a separate step; a Git push does not apply SQL or configure deployment secrets.

## Validation

`npm test` exercises the actual pages and Supabase SDK in Chromium with deterministic HTTP fixtures, including mobile layouts, persistence, refresh failure behavior, onboarding and provider requests. It does not send real account or provider requests. Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to select Chromium, or install the Playwright browser with `npx playwright install chromium` when system Chromium is unavailable.

Live verification additionally needs the deployed API and an authenticated account with the migration installed. Public channel linking does not prove ownership or grant access to private analytics. Watch time, impressions, revenue and historical daily growth require a future YouTube OAuth integration.


## Shared team workspaces

Workspace is a main dashboard section between Calendar and Settings, with its own `dash/workspace.js` and `dash/workspace.css` modules. Settings also keeps a shortcut, and existing `#team` links open Workspace. It is a separate shared area for video projects, scripts, assignments, checklists and comments; the existing Planner and Scripts remain personal. Owners can explicitly copy their personal video projects and their linked device scripts into a team workspace. Copies retain source IDs to skip already imported projects on retry. Standalone scripts are not imported.

**Activation:** run `supabase/migrations/20261024_team_workspaces.sql` once in the existing Supabase project's SQL editor. No Supabase administration connection is available in this development session; deploying the frontend does not apply SQL. Until activation, the Team screen shows a setup message and personal work remains available.

Each member uses their own verified account. Owners invite an email as Editor or Viewer; invitations appear in the recipient's Workspace screen and expire in 7 days. This release does not send invitation emails. Owners can change roles, remove members, or revoke invitations. Editors can change and delete shared projects. Viewers can read and comment. Membership policies protect reads; checked RPCs protect every mutation, including concurrent membership removal and revision conflicts. Owner removal/demotion is blocked. Ownership transfer, workspace deletion, project-specific access, attachments and simultaneous text editing are not included in this release. Account deletion is blocked by foreign keys while the user owns shared workspace records; do not remove those constraints to work around it.

Shared project changes require explicit Save; a stale revision keeps the draft open for export. Refresh loads teammate updates. There is no offline shared editing. Unsaved project drafts are protected on close and page exit. A shared project holds its script directly, independently of personal script links. Deleting a shared project removes its shared script and discussion after confirmation.

`npm test` runs the browser suite and PostgreSQL-based security tests using PGlite. Those security tests verify cross-account isolation, invitation email/expiry enforcement, owner protection, viewer restrictions, editor revocation, and stale revisions. Fixtures exercise UI behavior without accessing real accounts; live multi-user validation still requires applying the migration and two verified accounts.


## Pro and Razorpay activation

Run `supabase/migrations/20261024_billing.sql` once in Supabase SQL Editor. Configure the Backend-Vedhem Vercel project with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `OPENAI_API_KEY`. Keep these server-only. Optional `OPENAI_MODEL` defaults to gpt-4o-mini. Start with Razorpay test credentials; validate a complete test payment, webhook delivery, refund and expiry before live keys. Configure a webhook at `https://backend-vedhem.vercel.app/api/billing/webhook` for `payment.captured` and `refund.processed`, using the matching webhook secret.

The admin email must belong to a verified Supabase user; it is checked through protected database functions. Browser metadata, query parameters and local storage cannot grant Pro. Sign-in is still required for admins. Admin exemption covers Pro features, not other users' workspace data.

Payments are granted only after HMAC verification and/or a signed webhook plus a server fetch of the Razorpay payment with the expected account/order, captured status, amount and currency. Each pass lasts 30 days from the payment timestamp; overlapping passes do not stack. Refunds invalidate that purchase. Repeated capture events cannot restore a refunded purchase. Monthly AI usage is consumed atomically before calling the provider; failed or stopped submissions still count. Gateway or setup failures stay locked, including admin access when account verification is unavailable. No payment keys or billing administration connection were available during development; deployment alone does not activate billing.


## AI presentation

Vedhem AI opens with “What are we creating today?”, three suggestion cards and a responsive composer with a reply-style selector. New chat and Export chat appear once a conversation starts. A theme-aware canvas dot wave animates at 30fps, stops when the section is hidden and uses a static frame for reduced-motion preferences. Free or unverified access opens an accessible pricing dialog with a blurred backdrop; paid/admin access uses the existing backend entitlement check. Escape returns to Overview, and View plans opens Settings. No provider-key fields are shown. If replies are not configured, the composer preserves the draft and reports that replies are not available; it never fabricates AI output. Pricing displays ₹299/month and ₹2,999/year without feature lists. Yearly checkout is explicitly unavailable: the existing verified payment integration still purchases only a monthly 30-day pass. No yearly charge or automatic subscription is represented as implemented.

## Studio

The Studio button uses Space Grotesk at weight 600 (`--brand-studio-font`), as a compact brand accent. Studio headings use Bricolage Grotesque and body copy uses Instrument Sans, matching the main website. It has no arrow.

The user-supplied agency site is served at `/studio/index.html` (also `/studio/` on Vercel). The latest uploaded agency design lives in `studio/`. Its supplied layout, copy, clapperboard and service sections are retained. Theme integration is isolated in `studio/theme.css` and `studio/theme.js`; the canvas script reads the current theme for contrasting dots. Theme choice shares the main website’s `vedhem-theme` preference. Studio opens from the homepage navigation link and Explore Studio landing button, other public header actions, and its own dashboard section (`dash/studio.js`, `dash/studio.css`). Workspace remains second last.

The YouTube integration copy audit applies to the workspace and public product pages. The separately supplied multi-channel agency site is explicitly excluded at the top-level `studio/` directory.

To enable `studio.vedhem.com`, connect that hostname in Vercel and DNS, and route it to this directory or deploy `studio/` as a separate static project. Current links use the working same-domain directory and do not depend on subdomain configuration.

The homepage retains its original YouTube headline, description and responsive slideshow layout. Studio desktop and mobile navigation include Home links to the main website.

## Studio enquiry chat and staff inbox

Run `supabase/migrations/20261025_studio_chat.sql` in Supabase SQL Editor after the billing migration. It is rerunnable and enables Realtime publication entries when available. No browser keys or backend secrets are added. Until the migration is installed, Studio displays an unavailable message and never pretends to send enquiries.

Clients use Dashboard → Studio to create category-based enquiries, reply, see unread counts and close/reopen conversations. Explore Studio opens the public agency site. Briefs and messages accept plain text and reference links; file uploading and email notifications are not included. Each list shows the latest 100 accessible enquiries; message history loads in pages of 100.

Verified billing admins (including the configured owner) automatically receive the staff inbox and Manage Studio employees. Grant access by verified account email. Employees see unassigned enquiries and those assigned to them; they take an enquiry before replying. Admins can assign any employee and revoke access. Internal notes are excluded from client history and RLS reads. Direct database writes and self-promotion are denied.

Realtime events trigger authorized refreshes, with ten-second polling and manual Refresh as fallbacks. Conversation drafts are kept in the current tab while switching enquiries and are preserved on failed sends. Request IDs make identical retries idempotent. These are asynchronous enquiries, not an online-presence promise.

Run `supabase/migrations/20261025_studio_delete.sql` after the chat migration to enable deletion. Clients may permanently delete their own enquiries, including all messages and read markers; admins may delete any enquiry. Employees cannot delete another client's conversation. The dashboard asks for confirmation first.

Studio contact includes a Vedhem-logo login button. Its allowlisted `next=studio` destination survives password login, Google sign-in, signup/email confirmation and onboarding, opening Dashboard → Studio. Standard sign-in still opens Overview.

## Clean URLs

Vercel serves extensionless routes with `cleanUrls: true` and no trailing slash. All internal links and account destinations use origin-relative paths, so the deployment works on `https://vedhem.vercel.app` and on a future custom domain. `/` is the homepage, `/dashboard#ai` selects AI, and `/studio` serves the supplied agency site. Studio assets use absolute `/studio/` paths so refreshing the extensionless page loads the correct scripts and styles. Legacy `.html`, `/index` and Studio index links redirect to their canonical paths, retaining query strings and browser fragments.

Auth provider/email callbacks deliberately keep the previously registered `/login.html` and `/reset.html` aliases; Vercel redirects them to clean pages before scripts execute. This avoids requiring an immediate Supabase redirect allowlist change. The Supabase Site URL and allowed origins must still include the domain used for sign-in. No unowned custom domain is configured by this change. The service worker precaches clean routes and retains offline dashboard navigation.

## Branded loading states

`loading.js` / `loading.css` provide the shared Vedhem monogram animation for dashboard startup, AI access/replies, channel and workspace statuses, search results and pending form actions. The loader uses the exact original two-path logo, a staggered resolve and a masked light sweep. It decorates existing pending states without delaying requests or changing their status text, and removes itself when the state ends. Public pages load the same assets; the dashboard bundles them. Decorative SVGs are hidden from assistive technology, dimensions are intrinsic, and reduced-motion users see a still monogram.


## Shared theme ripple

The same `loading.js` / `loading.css` assets also own theme changes across public pages, account pages, Studio case studies and the dashboard bundle. A 520ms native View Transition reveals the new theme radially from the clicked theme button, including the dashboard Settings control. A broad gradient feathers the boundary for a soft, blurred edge; it does not blur the full page. Browsers with View Transitions but without registered CSS properties receive a short dissolve. It adds no dependencies, network requests, scroll listeners or persistent animation layers. Per-element CSS transitions are suppressed only during the ripple so the new snapshot has settled colors. Rapid toggles skip the running capture and keep the latest choice; completion or capture failure removes the temporary styles. Browsers without View Transitions and users requesting reduced motion switch without the ripple. The saved choice, cross-tab synchronization, back/forward restoration and accessible button labels share one handler. Studio's cursor glow now stops requesting frames when settled or hidden. Versioned shared assets and a service-worker cache bump deliver the new handler consistently to returning visitors.

Run `node --test --test-name-pattern="Shared theme ripple|Theme ripple keeps" tests/dashboard.test.cjs` after building for browser coverage of the public, account, Studio and dashboard controls, tab synchronization, rapid input, scroll preservation and unsupported-browser fallbacks.

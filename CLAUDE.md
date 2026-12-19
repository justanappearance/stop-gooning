# stop-gooning

Last trimmed: 2026-12-19

## What it does
Mike's combined tracker site (stop-gooning.vercel.app) with six tabs: gooning (since May 6, 2026),
internet (since June 30, 2026), lifting (how much of his workout he did each day), sax (days he
practiced saxophone), posting (days he posted a video on Instagram, plus total followers), weight, and score
(a behavior score over a 30-day run from Dec 15, 2026, built from the gooning, lifting, sax and posting data). All of
it comes from what he logs in Notion; the page is public.

## Architecture
Static `index.html`/`app.js`/`style.css` plus Vercel serverless functions in `api/`. Tabs are
`#gooning`, `#internet`, `#lifting`, `#sax`, `#posting`, `#weight`, `#score`; each fetches its data the first time it's shown.
One calendar (from May 2026) stays in place across gooning/internet/lifting and only its colors
change; weight shows just its chart (no numbers up top). `renderChart` draws the weight line chart: drag across it to
zoom into a date range (y axis refits), "All" resets, Ctrl+Z steps back (`weightRangeHistory`); the hint
sits under the chart on the left (`#chart-hint`), the legend on the right. Posting draws its own chart; lifting and sax are calendar only.
`EVENTS` in `app.js` marks trips (dates from Mike's footage\personal folders) and the July lifting
injury with colored dots and legend entries.
- Gooning and internet are stored in Supabase (REST, no client library), in the project shared with
  Mike's other trackers: tables `entries` (date PK, folded, almost) and `internet_entries` (date PK,
  relapsed). Daily crons copy Notion into them; older days were logged by hand through /admin pages.
- Lifting, sax and weight are read live from Notion on each request (cached 10 minutes), no table.
Deploys on push to `main`.

## File map
- `app.js` - one shared `renderCalendar` and `renderChart` (SVG, bar or line) used by every tab,
  plus a `show<Tab>` function each. Start dates are constants at the top.
- `lib/notion.js` - Notion database IDs, paginated query, date/tag helpers. Outside `api/` so it
  isn't a route.
- `api/entries.js`, `api/internet-entries.js` - read the two Supabase tables.
- `api/sync-notion.js` - cron: gooning days from the Energy Tracker's "Masturbated" tag. Add-only.
- `api/sync-internet.js` - cron: internet days from 2026-10-06 (right after the last /admin entry) on; clean only with "No Internet" in
  Potential Causes, otherwise relapsed (including days with no row).
- `api/lifting.js` - Energy Tracker Activities: Lifting = 1, 3/4 Lifting, 1/2 Lifting, 1/4 Lifting.
- `api/sax.js` - days with any Energy Tracker Activities tag containing "sax" (names read from the
  database schema, not hard-coded).
- `api/posting.js` - the posting tab's data: Instagram VIDEO posts per Central-time day (live from
  graph.instagram.com, token from Supabase `platform_tokens`) and follower counts from
  `platform_stats`, both maintained by the social media site. `lib/supabase.js` is the read helper.
- `api/weight.js` - Notion "Weight" database: weight is the row title, date is the created time.
- `api/log.js` + `admin.html`/`admin.js` - password-gated manual gooning log (`ADMIN_PASSWORD`).
  The internet one still lives at quitting-the-internet.vercel.app/admin.

- The score tab has no API route of its own: it reuses the gooning/lifting/sax/posting loads
  (`loads` cache) and computes everything in `app.js` (`score`, `scoreWeeks`).

## Known gotchas
- Behavior score counts only finished days (today is pending) and a lifting week only once it's
  over, so mid-week it never dips for workouts still to come. Weeks run Tuesday-Monday from
  SCORE_START; the run's last week is 2 days, so its target is 5 x 2/7 workouts.
- Vercel Hobby allows 12 functions per deployment; `api/` has 9. Over the limit the deploy just
  fails (the site keeps serving the previous one), so count before adding a route.
- The posting tab depends on days-until-i-make-one-dollar-on-social-media, which stays deployed:
  its daily /api/collect refreshes the Instagram token and writes follower counts. Deleting that
  project breaks the tab. Only one project may run that collector (TikTok refreshes daily).
- Vercel Hobby crons run once a day at most, roughly on time. `GET /api/sync-notion` or
  `/api/sync-internet` forces a sync; `?dry=1` shows what it would write.
- The Weight database's "Date" column is a Created time property, so a weigh-in entered late is
  dated the day it was entered.
- Before 2026-11-12 Mike only had the plain "Lifting" tag, so those days count as full workouts.
  Lifting stats count from 2026-11-23 (`LIFTING_RESTART`).
- Notion rows without a Date are skipped, not guessed.
- Data is fetched once per tab, then reused. Coming back to the browser tab after a minute or more
  clears it and reloads (a page left open over the weekend hid newly logged sax days, 2026-12-07).
  The API's own 10-minute CDN cache still applies on top.
- quitting-the-internet.vercel.app/ redirects here (`#internet`); its repo still owns that /admin.

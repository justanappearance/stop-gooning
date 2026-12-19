# Decisions

## Keep Supabase alive via Vercel Cron ping instead of migrating databases
- Decision: Added `api/keepalive.js` + a daily Vercel Cron entry in `vercel.json` (`0 0 * * *`) that pings Supabase with a trivial read, instead of switching to a different database service.
- Why: Supabase's free tier pauses a project after ~7 days of no API activity. The daily ping resets that inactivity clock, which directly solves the pausing problem with no changes to existing schema, env vars, or API routes.
- Rejected: Migrate to Vercel KV/Upstash Redis, migrate to Turso (SQLite), store entries as JSON in the git repo via GitHub API.
- Why rejected: All three require rewriting `api/entries.js` and `api/log.js`, migrating existing logged entries, and adopting a new service's quirks/credentials — real effort and risk for a dataset that's just a handful of dates. That trade only makes sense if the goal were leaving Supabase entirely, not just stopping the pause.
- Date: 2026-07-04

## Collapse START_DATE and STATS_START_DATE into a single date
- Decision: `app.js` used to have two separate dates — `START_DATE` (March 16, 2026, controlled which months/days the calendar rendered) and `STATS_START_DATE` (May 6, 2026, controlled streaks/day counts and the blue "start" marker). Removed `STATS_START_DATE` and made `START_DATE` = May 6, 2026 for both purposes.
- Why: The two-date split made the calendar show March/April and early May as placeholder "clean" days that never actually counted toward any stat, which read as confusing/wrong ("more than 79 clean days but it doesn't show that"). Mike confirmed May 6 is what he considers the real start.
- Date: 2026-07-27

## Folded days sync from Notion, add-only
- Decision: `api/sync-notion.js` reads Mike's Notion "Energy Tracker" database (ID hardcoded,
  token in the `NOTION_TOKEN` env var) and upserts `folded: true` for every row whose Activities
  multi-select contains "Masturbated". Runs daily via Vercel Cron (`0 11 * * *` UTC, about 5-6am
  Central); `GET /api/sync-notion` runs it on demand and `?dry=1` lists dates without writing.
- Why: Mike already logs this in Notion, so logging it again in /admin was double work and the site
  had fallen behind (first run added 9 days, Oct 13 to Nov 9).
- Add-only: never un-folds a day. Mike doesn't un-log days in Notion, and this keeps a Notion
  outage or edit from erasing site history. Days marked by hand in /admin but not in Notion stay.
- Rows with no Date are skipped and counted as `undated_rows` (2 on the first run).
- No auth on the endpoint: it only copies Notion's answer onto the already-public calendar.
- Rejected: Notion webhooks for instant updates.
- Why rejected: needs a public webhook endpoint with signature checks, more moving parts than a
  daily cron for one person logging once a day.
- Date: 2026-11-12

## One site, four tabs: gooning, internet, lifting, weight
- Decision: stop-gooning.vercel.app became the combined tracker (name kept, Mike's choice). The
  internet calendar moved in as a tab, reading the same `internet_entries` table, and its Notion
  sync (`api/sync-internet.js`) lives here because this Vercel project already has `NOTION_TOKEN`.
  quitting-the-internet.vercel.app/ now redirects to `#internet`.
- Why: Mike, 2026-11-12: the trackers are one record of his behavior and energy, and he logs them
  all in Notion.
- Lifting and weight read Notion live instead of syncing into Supabase: nothing else needs them,
  and live reads avoid a second copy. Cached 10 minutes at Vercel's edge.
- Calendars and charts share one renderer each (UI consistency rule); no chart library, plain SVG.
- Rejected: a new Vercel project and domain. Why rejected: Mike was fine with the existing name, and
  it would mean a new project, token and env vars for no gain.
- Date: 2026-11-12

## Lifting: partial workouts from Nov 12, all earlier gym days count as full
- Decision: Activities tags map to a share of the usual workout: "Lifting" 1, "3/4 Lifting",
  "1/2 Lifting", "1/4 Lifting". Lifting stats count from 2026-11-12 (second start), the graph and
  calendar show every day since the first Lifting tag (June 1, 2026).
- Why: Mike started logging partial workouts on Nov 12. Before that "Lifting" only meant he went,
  and he said to treat those days as full.
- Date: 2026-11-12

## Internet stats count from June 30 only
- Decision: Oct 20 (now Oct 22, see the updates below) is marked on the internet calendar as a second start, with no separate stats.
- Why: Mike, 2026-11-12, after trying a "since Oct 20" line: the all-time stats are enough.
- Date: 2026-11-12
- Update 2026-11-16: start dates are now always blue, even on a relapse day. Oct 20 is logged as
  relapsed (Oct 13-21 all are), and the old `.day-cell.start.folded` red rule hid the marker
  completely. Mike chose to keep Oct 20 and show it blue. The relapse still counts in the stats.
  Rejected: moving the restart to Oct 22, the first clean day after that run.
- Update 2026-11-16 (later): Mike changed his mind and moved the second start to Oct 22 after all,
  as the simpler choice. Start dates stay always-blue, so a start on a relapse day can't vanish again.

## Fixed calendar, event markers, lifting chart from Nov 12, internet sync from Oct 6
- Decision: one shared calendar that recolors per tab instead of a calendar per tab; `EVENTS`
  (Yellowstone May 22-25, Guatemala Jun 10-14, Denver Sep 26-27, lifting injury Jul 16-27 on the
  lifting tab only) shown as corner dots plus legend entries; the lifting bar chart sits under the
  calendar and covers only Nov 12 on, with 1M (default)/3M/1Y/All, and weight uses the same chart.
- Internet sync start moved from Oct 20 to Oct 6: Mike's rule is that any day without "No Internet"
  means he used it, and Oct 6-19 had nothing logged, so they had been showing as clean.
- Why: Mike, 2026-11-12. Trip dates come from his photo folders, converted from the UTC filenames
  to Central time; the injury range is the July gap in his Lifting tags, which he confirmed.
- Rejected: storing events in Notion or Supabase. Why rejected: a handful of past events; a list in
  app.js is simpler until he adds them often.
- Date: 2026-11-12

## Events share one marker; hover names them
- Decision: every event uses the same purple corner dot and one legend entry ("special event");
  the day's tooltip gives the event and its dates. Replaces the color-per-event version from earlier
  the same day.
- Why: Mike, 2026-11-12: a new color per event was too much; hovering is enough.
- Date: 2026-11-12

## Weight graph shows a 7-day average line
- Decision: the weight chart draws each weigh-in as a dot on a faint line, plus a solid white line
  of the average of the weigh-ins in the 7 days up to each one (`rollingAverage` in app.js).
- Why: Mike, 2026-11-12, wanted a line showing his overall direction. Day-to-day weight swings on
  water alone, so an average shows the trend better than the raw points.
- Rejected: a straight line from his first to latest weigh-in.
- Why rejected: it hides everything in between, and changes meaning with the range buttons.
- Date: 2026-11-12

## Chart range buttons: All first; weight opens on All, lifting on 1M
- SUPERSEDED 2026-12-19 by "Weight chart: drag to pick a range" (end of file).
- Decision: buttons read All, 1M, 3M, 1Y on both charts; each chart remembers its own choice.
- Why: Mike, 2026-11-12: the full weight history is the view he cares about most. Lifting stays on
  the past month, as he asked earlier.
- Date: 2026-11-12

## Hovering an event day highlights the whole event
- Decision: hovering any day of an event outlines every day of that event in purple with a slow
  pulse (`highlightEvent` in app.js, delegated on the calendar). Legend entry is just "special event".
- Why: Mike, 2026-11-12: wants to see which days belong together.
- Date: 2026-11-12

## July 12 marked as an injury day on the lifting calendar
- Decision: `INJURY_DAYS` in app.js (currently 2026-07-12) are red on the lifting calendar, with an
  "injury" legend entry and tooltip, overriding that day's logged workout. The Jul 16-27 event is
  renamed "break after injury". Event dots now only appear on days the current tab tracks.
- Why: Mike, 2026-11-12: the injury happened on July 12 and explains the break that followed.
- Date: 2026-11-12

## Custom instant tooltip; event pulse darkens only
- Decision: event and injury days carry `data-tip` instead of `title`, shown by the page's own
  tooltip above the day the moment the mouse enters (`hoverDay` in app.js). The event pulse goes
  from normal to 70% brightness instead of brighter.
- Why: Mike, 2026-11-12: the browser's tooltip was slow and plain, and the bright phase of the pulse
  washed the colors out.
- Date: 2026-11-12

## Chart hover shows the nearest day's numbers
- Decision: moving the mouse over a chart snaps to the nearest day, marks it with a dot (and one on
  the 7-day average line for weight) and shows "date: value · 7-day avg" in the page tooltip. Same
  for the lifting bars. SVG `<title>` tooltips removed.
- Why: Mike, 2026-11-12: wanted the numbers to pop up on hover. Snapping to the nearest day means
  he doesn't have to hit a 3px dot or the thin line exactly.
- Date: 2026-11-12

## Events and injuries on the weight graph; Vietnam added
- Decision: the weight chart shades each event as a purple band and draws injury days as a red line;
  hovering names the event or injury under the cursor (matched to the cursor's day, since trips often
  have no weigh-ins). Added Vietnam (Mar 26 - Apr 8, from footage\personal\family\vietnam 2026); it
  predates the calendars, so it only shows on the weight graph.
- Why: Mike, 2026-11-12: wanted the trips and the injury visible against his weight.
- Date: 2026-11-12

## Lifting stats restart on Nov 23
- Decision: lifting stats ("since", workouts, gym days, average) and the blue start marker now count
  from 2026-11-23. The bar graph still starts Nov 12 (`PARTIAL_LIFTING_START`), when partial
  workouts were first logged, since those days carry real data.
- Why: Mike, 2026-12-01, asked for a new lifting start date on Nov 23.
- Rejected: starting the bar graph on Nov 23 too. Why rejected: it would hide 11 days of real
  partial-workout data for no gain; the graph opens on 1M anyway.
- Date: 2026-12-01

## Sax tab: practice days from any Activities tag containing "sax"
- Decision: a fifth tab, `#sax`, read live from the Energy Tracker like lifting (`api/sax.js`).
  The API reads the Activities options from the database and uses every one with "sax" in its
  name, instead of hard-coding the tag. Practice is yes/no per day: green on the calendar, equal
  bars on the shared bar chart (1M default), starting on the first logged day (June 1, 2026).
  Which tabs show the chart is now a `hasChart` flag on each tracker instead of a name check.
- Why: Mike, 2026-12-01, wants to see on a graph when he practices. The tag name was told by voice
  ("Sacs Sax") and there's no Notion token on his PC to check it, so matching by substring can't
  come back silently empty.
- Rejected: weekly practice counts as the graph. Why rejected: the shared chart draws daily
  bars (UI consistency with lifting), and "when I practice" is per day; the calendar already shows
  the pattern.
- Date: 2026-12-01

## Posting tab: Instagram video days (green/red) and total followers
- Decision: a `#posting` tab. `api/posts.js` lists Mike's Instagram media live
  (`graph.instagram.com/me/media`) and counts VIDEO items per Central-time day: green if he posted,
  red if not, from 2026-07-27 (the day he set the social media goal; follower counts start then
  too). `api/followers.js` reads the daily follower counts from the shared Supabase
  `platform_stats` table; the chart is their total across Instagram, TikTok and both YouTube
  channels. Stats reuse `streakStats` (streak, days posted, days missed).
- Both read data owned by days-until-i-make-one-dollar-on-social-media: the Instagram token in
  `platform_tokens`, which that project's daily `/api/collect` refreshes, and the follower rows it
  writes. This site only reads them, so that site's cron must keep running.
- Why: Mike, 2026-12-01: posting every day is the goal; the old site's elapsed-day counter wasn't
  telling him anything. Instagram because he posts the same videos on TikTok and Instagram matters
  most to him, and its media list has real timestamps under the scope already granted (TikTok's
  would need the never-granted `video.list` scope).
- Rejected: an Energy Tracker "Posted" tag. Why rejected: he doesn't log it, and Instagram knows.
  Rejected: refreshing the token here too. Why rejected: two writers of one token can race and
  invalidate each other's copy.
- Date: 2026-12-01

## Lifting and sax: calendar only, bar graphs removed
- Decision: removed the bar graphs under the lifting and sax calendars, and with them the chart's
  bar mode and `PARTIAL_LIFTING_START`. Only weight and posting have a chart now (`hasChart`).
- Why: Mike, 2026-12-01: the bars weren't telling him anything the calendar doesn't.
- Date: 2026-12-01

## Posting stats start Nov 24; older posts still shown
- Decision: `POSTING_START` is 2026-11-24. Stats (streak, days posted, days missed) count from
  there. The calendar shows every post since the calendar's start in green; before Nov 24 a day
  without a post is gray, not red.
- Why: Mike, 2026-12-01: Nov 24 is when he set out to post every day, but he wants the older
  posts visible. The first version used July 27 only because that's when the social media
  site's follower counts began.
- Date: 2026-12-01

## Follower collection and Instagram/TikTok logins moved here from the social media site
- Decision: `api/collect.js` (daily cron, 13:00 UTC), `lib/{youtube,instagram,instagramToken,
  tiktok,tiktokToken,upsertStat}.js` and the four OAuth routes were copied from
  days-until-i-make-one-dollar-on-social-media unchanged, so Mike can delete that site. The OAuth
  redirect URLs are now constants in `lib/redirectUris.js` instead of env vars. privacy.html,
  terms.html and the TikTok verification file came along because the developer apps link to them.
- Tokens live in Supabase `platform_tokens`, so nothing had to be reconnected. Reconnecting later
  (only if a token is revoked) needs the new redirect URLs added in the Meta and TikTok developer
  apps first.
- Env vars this needs, copied by hand from the old project: YOUTUBE_API_KEY,
  YOUTUBE_CHANNEL_HANDLE, YOUTUBE_CHANNEL_HANDLE_2, TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET,
  INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET.
- Only one project may run the collector: TikTok's access token lasts ~24h, so every run
  refreshes it, and two projects refreshing with the same refresh token can race.
- Why: Mike, 2026-12-01: everything he tracks lives on this site now.
- Rejected: keeping the old site alive just for its cron. Why rejected: Mike wants it gone, and
  the code is small.
- Date: 2026-12-01

## Stay under Vercel Hobby's 12-function limit
- Decision: the move above took `api/` to 16 functions and Vercel refused the deploy (Hobby
  allows 12 per deployment). Now 11:
  - The four OAuth steps live in `lib/connect/` behind one `api/connect.js`. A `vercel.json`
    rewrite maps `/api/{instagram,tiktok}-{authorize,callback}` to it, so the registered redirect
    URLs keep their paths.
  - `api/posts.js` + `api/followers.js` became `api/posting.js`, one response for the tab.
  - `api/keepalive.js` and its cron are gone: the sync crons and `api/collect.js` touch
    Supabase every day already.
- Rule: before adding a route, count `api/*.js`. Put rarely-used handlers in `lib/` behind a
  dispatcher instead of adding a function.
- Date: 2026-12-01

## Posting calendar goes back to the first video
- Decision: `renderCalendar` takes an optional `firstMonth` (default CALENDAR_START). The posting
  tab passes the month of the first Instagram video (Feb 2025), so its calendar is longer than
  the others, which still share May 2026.
- Why: Mike, 2026-12-01, wanted the whole posting history. This relaxes the "calendar stays put
  across tabs" rule for posting only. The rule stays for the other tabs because their starts
  are close together.
- Date: 2026-12-01

## Collector move undone: the social media site stays up
- Decision: removed `api/collect.js`, the OAuth routes and pages, and their libs and cron/rewrite
  from this repo. days-until-i-make-one-dollar-on-social-media keeps collecting and refreshing
  the tokens; this site only reads them, as before.
- Why: Mike, 2026-12-01: recovering the 5 secret env vars (Vercel won't reveal Sensitive values)
  wasn't worth it to him, and the old site costs nothing to leave running. Leaving the copy here
  would have been a second TikTok refresher racing the first.
- If revisited: commit 74aab7d plus the function-limit fix after it have the working move; the
  env vars to recreate are listed in the entry above.
- Date: 2026-12-01

## Posting history hidden by default behind "show full history"
- Decision: the posting calendar starts at CALENDAR_START like every other tab. A small pill
  button under the legend ("show full history" / "hide older posts", same style as the chart
  range buttons) switches it to start at the first video. It only shows when there are posts
  before CALENDAR_START. The choice lasts until the page reloads.
- Why: Mike, 2026-12-01, the same day the full history went in: he'd rather have the calendar
  match the other tabs and keep the history one click away.
- Also: the sax tab's title is now "sax practice tracker" (Mike's wording).
- Date: 2026-12-01

## Posting tab: per-platform follower chart in Chart.js, like the old social media site
- Decision: the posting tab's chart is the old site's "Sub / Follower Count" graph copied
  as-is: Chart.js 4.4.7 from jsDelivr, one line each for YouTube main, the 2nd channel,
  Instagram and TikTok, plus a dashed YouTube total, with the same colors, title, legend and
  tooltip. It replaces the single total-followers line, and posting no longer uses the range
  buttons.
- Why: Mike, 2026-12-01: tracking each platform separately is useful, and he wanted it to look
  the same as before.
- Exception to the shared renderChart: that SVG renderer draws one series without a legend.
  Teaching it multi-series plus a legend would mean rebuilding Chart.js badly, and Mike asked for
  the old look specifically. Weight keeps renderChart.
- Date: 2026-12-01

## Lifting: "gym days all time" stat removed
- Decision: dropped the fourth lifting tile and the "all time since Jun 1" note. Lifting now shows
  workouts done, gym days and average, all since Nov 23.
- Why: Mike, 2026-12-01: "all time" only went back to June 1, not his whole life, so it wasn't a
  meaningful number.
- Date: 2026-12-01

## Sax: only "days practiced"
- Decision: the sax tab shows one stat, days practiced. The last-7-days, last-30-days and
  days-since-last-practice tiles and the "since Jun 1" note are gone.
- Why: Mike, 2026-12-01: the others are unnecessary.
- Date: 2026-12-01

## Posting: follower chart hidden behind a button
- Decision: the "Sub / Follower Count" chart is collapsed by default; a "show follower count"
  button (same pill style as "show full history") expands it. Not remembered across visits.
- Why: Mike, 2026-12-03: he'd rather not see it by default, only when he decides to.
- Rejected: remembering the open/closed state in localStorage.
- Why rejected: not asked for; default-hidden on every visit is what he described.
- Date: 2026-12-03

## Posting: no follower numbers up top; history button below the event legend
- Decision: removed the "total followers" stat and the "since Nov 24 · Instagram N · ..." line.
  The tab keeps day streak / days posted / days missed. The "show full history" button moved out of
  the posting panel to just below the shared special-event legend (`#posting-history-toggle`).
- Why: Mike, 2026-12-03: he just wants to see whether he posted, not follower counts (no
  show/hide for these, just gone; the chart still has its button). The legend reads better above
  the button.
- Rejected: moving the events legend into each panel.
- Why rejected: it's shared by every tab; moving the one posting-only button is the smaller change.
- Date: 2026-12-03

## Behavior score tab
- Decision: a "score" tab (last, on the right) for a 30-day run, Dec 15, 2026 - Jan 13, 2027. Four
  habits weighted equally, each as the share of what was possible: no gooning (daily), sax
  practice (daily), posting a video (daily), lifting (5 full workouts a week; partial workouts
  count as their share; a week's extra workouts don't carry over; weeks run from the start date,
  a Tuesday, and the last 2-day week's target is scaled to 5 x 2/7). Score = average of the four.
  Only finished days count; a lifting week counts once it's over. Calendar colors days by how
  many of the 3 daily habits were done; hover lists each habit plus that day's lifting.
- Left out: internet (Mike: fine using it either way) and weight (waiting until his stomach
  infection passes; he may add it in about a week). A coding tracker was considered and dropped
  for now - he codes almost daily already.
- Why: Mike, 2026-12-15: wants one end-of-day number for how close he's living to the person he
  wants to become.
- Rejected: points per day summed into a total; a new API route.
- Why rejected: percentages keep habits of different cadence (daily vs weekly) comparable; the
  data is already loaded by the other tabs, and Vercel Hobby caps functions at 12.
- Date: 2026-12-15
- Update 2026-12-15 (later, Mike): tab named "behavior score"; no text line under the numbers and no
  color legend (greener = better is enough), no special events on this tab; the calendar shows
  through January with the end date (Jan 13) marked in blue like the start ("start & end date").

## Weight chart: drag to pick a range instead of 1M/3M/1Y; no numbers up top
- Decision: dragging across the weight chart zooms it to that date range, with the y axis fitted to the weigh-ins in it; an "All" button goes back to the full history. The range is kept while the page is open (`weightRange`). The four weight numbers above the chart (latest, vs 7 days, vs 30 days, weigh-ins) are gone.
- Why: Mike, 2026-12-19, making a video about struggling to gain weight (about 195 in early November, down to 188): he wants to show exactly the stretch where it changed, which fixed 1M/3M/1Y windows don't line up with. "You could delete all the numbers at the top... even the latest is not all that relevant."
- Rejected: keeping the 1M/3M/1Y buttons next to the drag; start/end date fields.
- Why rejected: Mike said the drag can replace them; date fields are slower than dragging and look worse in a recording.
- Details: a drag under 2 days or ~6 px counts as a click; the date range shows while dragging and hides on release so it isn't left in a recording. Mouse only (the page is recorded on the PC).
- Date: 2026-12-19

## Weight chart: Ctrl+Z steps back through zooms; hint moved under the chart - 2026-12-19
- Decision: Ctrl+Z on the weight tab goes back to the previous range (each drag and each "All" click is a step). The "drag across the graph to zoom in · Ctrl+Z to go back" hint sits under the chart on the left, opposite the legend; "All" stays top right.
- Why: Mike, 2026-12-19, after trying the drag: "could CtrlZ go back" and "put that in the bottom left corner of the graph... the all position is completely fine".
- Rejected: a "Back" button next to All.
- Why rejected: Mike asked for Ctrl+Z; a button would also show in his recordings.

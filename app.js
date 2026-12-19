const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December']
const DAY_HEADERS = ['Su','Mo','Tu','We','Th','Fr','Sa']

const GOONING_START = new Date(2026, 4, 6) // May 6, 2026
const INTERNET_START = new Date(2026, 5, 30) // June 30, 2026 - stats count from here
// Second internet start (Mike, 2026-11-12): marked on the calendar only; he didn't want separate stats.
const INTERNET_RESTART = new Date(2026, 9, 22) // October 22, 2026 - first clean day after Oct 13-21
// When Mike set out to post a video every day (Mike, 2026-12-01). Posting stats count from here;
// earlier posts still show green on the calendar, but a day without one isn't a miss.
const POSTING_START = new Date(2026, 10, 24) // November 24, 2026
const LIFTING_START = new Date(2026, 5, 1) // June 1, 2026 - first "Lifting" tag in the Energy Tracker
// Lifting stats count from here (Mike, 2026-12-01: a new start date).
const LIFTING_RESTART = new Date(2026, 10, 23) // November 23, 2026
// Behavior score: a 30-day run from Dec 15, 2026 (Mike, 2026-12-15).
const SCORE_START = new Date(2026, 11, 15)
const SCORE_DAYS = 30
const SCORE_END = new Date(2026, 11, 15 + SCORE_DAYS - 1) // January 13, 2027
const WORKOUTS_PER_WEEK = 5
// One calendar is shared by every day-by-day tab and stays put when switching tabs (Mike,
// 2026-11-12), so it spans from the earliest tracker's start; days before a tab's own start are blank.
const CALENDAR_START = GOONING_START

// Trips and other things that explain a stretch of days. Dates come from Mike's photo folders
// (footage\personal), converted to Central time. `tabs` limits an event to some tabs. All events
// share one marker; hovering a day names it (Mike, 2026-11-12: no color per event).
const EVENTS = [
  { label: 'Vietnam', start: '2026-03-26', end: '2026-04-08' }, // before the calendars start; weight graph only
  { label: 'Yellowstone', start: '2026-05-22', end: '2026-05-25' },
  { label: "Cheef's Wedding", start: '2026-06-10', end: '2026-06-14' },
  { label: "Tam's Engagement", start: '2026-09-26', end: '2026-09-27' },
  // Mike, 2026-12-14: explains his off days that week; lowercase with "?" is his wording, as he's unsure.
  { label: 'stomach infection?', start: '2026-12-09', end: '2026-12-13' },
]

// Chart time frames; "all" starts at the chart's own first day.

function formatDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function shortDate(d) {
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`
}

function daysBefore(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() - days)
  return d
}

function startOfToday() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

async function fetchJSON(url, fallback) {
  try {
    const resp = await fetch(url)
    if (resp.ok) return await resp.json()
  } catch (e) {
    console.error(`Failed to load ${url}`, e)
  }
  return fallback
}

function setStat(panel, name, value) {
  panel.querySelector(`[data-stat="${name}"]`).textContent = value
}

// ---- Events ----

function eventsFor(tab) {
  return EVENTS.filter(e => !e.tabs || e.tabs.includes(tab))
}

function eventTitle(e) {
  return `${e.label} (${shortDate(parseDate(e.start))}–${shortDate(parseDate(e.end))})`
}

// ---- Calendar ----

// cellClass(dateStr, isToday) returns the status class for a day on or after `start`, or null to
// leave it blank. `markers` are the start dates drawn in blue. Months begin at CALENDAR_START so
// the calendar stays put when switching tabs; `firstMonth` overrides that for a tab whose history
// goes further back (posting - Mike, 2026-12-01: show every video back to his first).
// `tipFor(dateStr)` optionally gives a day its own hover text (the score tab's per-habit breakdown).
// `lastMonth` lets a tab show months still ahead (the score tab shows its whole run, end date included);
// `showEvents: false` leaves special-event dots off.
function renderCalendar({ tab, start, markers, cellClass, firstMonth = CALENDAR_START, lastMonth = null, end = null, tipFor = null, showEvents = true }) {
  const container = document.getElementById('calendar')
  const today = startOfToday()
  const todayStr = formatDate(today)
  const markerStrs = new Set(markers.map(formatDate))
  const events = showEvents ? eventsFor(tab) : []
  const lastShown = lastMonth && lastMonth > today ? lastMonth : today
  container.innerHTML = ''

  for (let first = new Date(firstMonth.getFullYear(), firstMonth.getMonth(), 1); first <= lastShown;
       first = new Date(first.getFullYear(), first.getMonth() + 1, 1)) {
    const monthEl = document.createElement('div')
    monthEl.className = 'month'
    monthEl.innerHTML = `<div class="month-name">${MONTH_NAMES[first.getMonth()]} ${first.getFullYear()}</div>` +
      `<div class="day-headers">${DAY_HEADERS.map(h => `<div class="day-header">${h}</div>`).join('')}</div>`

    const gridEl = document.createElement('div')
    gridEl.className = 'day-grid'
    for (let i = 0; i < first.getDay(); i++) {
      gridEl.insertAdjacentHTML('beforeend', '<div class="day-cell empty"></div>')
    }

    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(first.getFullYear(), first.getMonth(), day)
      const dateStr = formatDate(date)
      const isToday = dateStr === todayStr
      const cell = document.createElement('div')
      cell.className = 'day-cell'
      const status = date < start || date > today || (end && date > end) ? null : cellClass(dateStr, isToday)
      cell.classList.add(...(status || 'empty').split(' '))
      if (isToday) cell.classList.add('today')
      if (markerStrs.has(dateStr)) cell.classList.add('start')
      const event = events.find(e => e.start <= dateStr && dateStr <= e.end)
      // Only on days this tab tracks; a dot floating in a blank month reads as noise.
      if (event && status) {
        cell.classList.add('event')
        cell.dataset.event = EVENTS.indexOf(event)
        cell.dataset.tip = eventTitle(event)
      }
      const ownTip = status && tipFor && tipFor(dateStr)
      if (ownTip) cell.dataset.tip = cell.dataset.tip ? `${ownTip} · ${cell.dataset.tip}` : ownTip
      if (cell.classList.contains('injury')) cell.dataset.tip = cell.dataset.tip ? `injury · ${cell.dataset.tip}` : 'injury'
      cell.innerHTML = `<span class="day-number">${day}</span>`
      gridEl.appendChild(cell)
    }
    monthEl.appendChild(gridEl)
    container.appendChild(monthEl)
  }
}

// ---- Chart ----

// One SVG line chart over [from, to] (to defaults to today). points: [{ date: Date, value }]; `trend` (same shape,
// optional) is drawn as a solid line over the faint day-to-day one. Bars were dropped with the
// lifting and sax graphs (Mike, 2026-12-01).
// `events` are shaded as bands and `injuries` (date strings) drawn as red lines; hovering names them.
// With `onSelect`, dragging across the chart picks a range and calls onSelect(from, to).
function renderChart({ points, from, to = startOfToday(), yMin, yMax, formatY, trend = [], events = [], injuries = [], onSelect }) {
  const W = 900, H = 260, left = 44, right = 12, top = 12, bottom = 28
  const last = to
  const span = Math.max(1, Math.round((last - from) / 864e5))
  const x = d => left + ((d - from) / 864e5 / span) * (W - left - right)
  const y = v => top + (1 - (v - yMin) / (yMax - yMin)) * (H - top - bottom)

  const parts = []
  for (const tick of [yMin, (yMin + yMax) / 2, yMax]) {
    parts.push(`<line class="grid" x1="${left}" x2="${W - right}" y1="${y(tick)}" y2="${y(tick)}"/>`)
    parts.push(`<text class="axis" x="${left - 6}" y="${y(tick) + 4}" text-anchor="end">${formatY(tick)}</text>`)
  }
  // Weekly date labels for short ranges (every few days for a range under 3 weeks), month names for long ones.
  if (span <= 100) {
    const step = span < 21 ? Math.max(1, Math.ceil(span / 7)) : 7
    for (let d = new Date(from); d <= last; d.setDate(d.getDate() + step)) {
      // A label at the right edge would be cut off; right-align it instead.
      const anchor = x(d) > W - right - 25 ? 'end' : 'middle'
      parts.push(`<text class="axis" x="${anchor === 'end' ? W - right : x(d)}" y="${H - 8}" text-anchor="${anchor}">${shortDate(d)}</text>`)
    }
  } else {
    for (let m = new Date(from.getFullYear(), from.getMonth() + 1, 1); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      parts.push(`<text class="axis" x="${x(m)}" y="${H - 8}" text-anchor="middle">${MONTH_NAMES[m.getMonth()].slice(0, 3)}</text>`)
    }
  }
  const fromStr = formatDate(from), toStr = formatDate(last)
  const shownEvents = events.filter(e => e.end >= fromStr && e.start <= toStr)
  for (const e of shownEvents) {
    const start = parseDate(e.start < fromStr ? fromStr : e.start)
    const end = parseDate(e.end > toStr ? toStr : e.end)
    end.setDate(end.getDate() + 1) // shade through the end of the last day
    if (end > last) end.setTime(last.getTime()) // the chart's last day is its right edge
    parts.push(`<rect class="event-band" x="${x(start)}" y="${top}" width="${Math.max(2, x(end) - x(start))}" height="${H - top - bottom}"/>`)
  }
  for (const day of injuries.filter(d => d >= fromStr && d <= toStr)) {
    parts.push(`<line class="injury-line" x1="${x(parseDate(day))}" x2="${x(parseDate(day))}" y1="${top}" y2="${H - bottom}"/>`)
  }
  const visible = points.filter(p => p.date >= from && p.date <= last)
  parts.push(`<polyline class="line${trend.length ? ' faint' : ''}" points="${visible.map(p => `${x(p.date)},${y(p.value)}`).join(' ')}"/>`)
  const trendVisible = trend.filter(p => p.date >= from && p.date <= last)
  if (trendVisible.length) {
    parts.push(`<polyline class="trend" points="${trendVisible.map(p => `${x(p.date)},${y(p.value)}`).join(' ')}"/>`)
  }
  for (const p of visible) {
    parts.push(`<circle class="point" cx="${x(p.date)}" cy="${y(p.value)}" r="3"/>`)
  }
  parts.push('<circle class="hover-dot" r="5" visibility="hidden"/><circle class="hover-dot trend-dot" r="5" visibility="hidden"/>')
  parts.push(`<rect class="drag-select" y="${top}" height="${H - top - bottom}" visibility="hidden"/>`)
  const chart = document.getElementById('chart')
  chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${parts.join('')}</svg>`

  // Hovering anywhere over the chart picks the nearest day and shows its numbers in the page
  // tooltip (Mike, 2026-11-12), so a point or the average line doesn't need to be hit exactly.
  const svg = chart.querySelector('svg')
  const [dot, trendDot] = svg.querySelectorAll('.hover-dot')
  const trendByTime = new Map(trend.map(p => [p.date.getTime(), p.value]))
  const toSvg = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const plotX = sx => Math.min(W - right, Math.max(left, sx))
  // The day at an x position, rounded to the nearest whole day.
  const dayAt = sx => daysBefore(from, -Math.round(((plotX(sx) - left) / (W - left - right)) * span))
  const selectRect = svg.querySelector('.drag-select')
  let dragStart = null
  if (onSelect) {
    svg.classList.add('selectable')
    svg.onmousedown = e => {
      if (e.button !== 0) return
      e.preventDefault() // no text selection while dragging
      dragStart = plotX(toSvg(e).x)
      const stop = up => {
        window.removeEventListener('mouseup', stop)
        const end = plotX(toSvg(up).x)
        const start = dragStart
        dragStart = null
        selectRect.setAttribute('visibility', 'hidden')
        tooltip.hidden = true
        const a = dayAt(Math.min(start, end)), b = dayAt(Math.max(start, end))
        // A click or a tiny drag isn't a selection; a range needs at least 2 days.
        if (Math.abs(end - start) >= 6 && b - a >= 2 * 864e5) onSelect(a, b)
      }
      window.addEventListener('mouseup', stop)
    }
  }
  svg.onmousemove = e => {
    if (!visible.length) return
    const at = toSvg(e)
    if (dragStart !== null) {
      const x1 = plotX(at.x)
      selectRect.setAttribute('x', Math.min(dragStart, x1))
      selectRect.setAttribute('width', Math.abs(x1 - dragStart))
      selectRect.setAttribute('visibility', 'visible')
      dot.setAttribute('visibility', 'hidden')
      trendDot.setAttribute('visibility', 'hidden')
      const a = dayAt(Math.min(dragStart, x1)), b = dayAt(Math.max(dragStart, x1))
      showTooltip(`${shortDate(a)} – ${shortDate(b)}`, selectRect.getBoundingClientRect())
      return
    }
    const near = visible.reduce((best, p) => Math.abs(x(p.date) - at.x) < Math.abs(x(best.date) - at.x) ? p : best)
    const avg = trendByTime.get(near.date.getTime())
    dot.setAttribute('cx', x(near.date))
    dot.setAttribute('cy', y(near.value))
    dot.setAttribute('visibility', 'visible')
    trendDot.setAttribute('visibility', avg === undefined ? 'hidden' : 'visible')
    if (avg !== undefined) {
      trendDot.setAttribute('cx', x(near.date))
      trendDot.setAttribute('cy', y(avg))
    }
    // Events and injuries are matched to the day under the cursor, not the nearest weigh-in:
    // trips often have no weigh-ins at all. Injuries get 3 days of slack to be easy to hit.
    const cursor = new Date(from)
    cursor.setDate(cursor.getDate() + Math.floor(((at.x - left) / (W - left - right)) * span))
    const cursorStr = formatDate(cursor)
    const event = shownEvents.find(e => e.start <= cursorStr && cursorStr <= e.end)
    const injury = injuries.find(d => Math.abs(parseDate(d) - cursor) <= 3 * 864e5)
    const label = `${shortDate(near.date)}: ${formatY(near.value)}` +
      (avg === undefined ? '' : ` · 7-day avg ${formatY(avg)}`) +
      (event ? ` · ${event.label}` : '') + (injury ? ` · injury ${shortDate(parseDate(injury))}` : '')
    showTooltip(label, (avg === undefined ? dot : (avg > near.value ? trendDot : dot)).getBoundingClientRect())
  }
  svg.onmouseleave = () => {
    dot.setAttribute('visibility', 'hidden')
    trendDot.setAttribute('visibility', 'hidden')
    tooltip.hidden = true
  }
}

// Average of the weigh-ins in the `days` days up to and including each one - daily weight swings
// a pound or two on water alone, so this is what shows the real direction (Mike, 2026-11-12).
function rollingAverage(points, days) {
  return points.map(p => {
    const window = points.filter(q => q.date <= p.date && q.date > daysBefore(p.date, days))
    return { date: p.date, value: window.reduce((sum, q) => sum + q.value, 0) / window.length }
  })
}

// Mike picks the range by dragging across the chart (Mike, 2026-12-19: for his videos he wants to
// show exactly the stretch where his weight changed, so the fixed 1M/3M/1Y buttons went). "All" goes
// back to the full history. The choice is kept while the page is open, so a data reload keeps it.
// Ctrl+Z steps back through earlier ranges, "All" included (Mike, 2026-12-19).
let weightRange = null // null = all, else { from, to }
const weightRangeHistory = []
let redrawWeight = null
function setWeightRange(range) {
  if (range === weightRange) return
  weightRangeHistory.push(weightRange)
  weightRange = range
  redrawWeight()
}
function renderRangeControls(draw) {
  redrawWeight = () => renderRangeControls(draw)
  const container = document.getElementById('range-tabs')
  container.innerHTML = `<button type="button" class="${weightRange ? '' : 'active'}">All</button>`
  container.querySelector('button').onclick = () => setWeightRange(null)
  document.getElementById('chart-hint').textContent = 'drag across the graph to zoom in · Ctrl+Z to go back'
  draw(weightRange, setWeightRange)
}
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return
  if (document.getElementById('panel-weight').hidden || !weightRangeHistory.length) return
  e.preventDefault()
  weightRange = weightRangeHistory.pop()
  redrawWeight()
})

// ---- Clean/bad trackers (gooning, internet) ----

function streakStats(isBad, start) {
  const today = startOfToday()
  const yesterday = daysBefore(today, 1) // today is still pending
  let longest = 0
  let run = 0
  let bad = 0
  for (const d = new Date(start); d <= yesterday; d.setDate(d.getDate() + 1)) {
    if (isBad(formatDate(d))) {
      bad++
      run = 0
    } else {
      run++
      longest = Math.max(longest, run)
    }
  }
  const pastDays = Math.round((today - start) / 864e5)
  return { current: run, longest, bad, clean: pastDays - bad }
}

function cleanTracker({ url, start, markers, isBad, extraClass }) {
  return {
    load: () => fetchJSON(url, []),
    show(panel, entries, tab) {
      const byDate = {}
      for (const e of entries) byDate[e.date] = e
      const bad = dateStr => Boolean(byDate[dateStr] && isBad(byDate[dateStr]))

      const stats = streakStats(bad, start)
      setStat(panel, 'current-streak', stats.current)
      setStat(panel, 'longest-streak', stats.longest)
      setStat(panel, 'clean', stats.clean)
      setStat(panel, 'bad', stats.bad)

      renderCalendar({
        tab, start, markers,
        cellClass(dateStr, isToday) {
          if (bad(dateStr)) return 'folded'
          const extra = extraClass && byDate[dateStr] && extraClass(byDate[dateStr])
          if (extra) return extra
          return isToday ? null : 'clean'
        },
      })
    },
  }
}

// ---- Lifting ----

const LIFT_CLASS = { 0.25: 'lift-1', 0.5: 'lift-2', 0.75: 'lift-3', 1: 'lift-4' }
// Days Mike got hurt lifting, shown red on the lifting calendar whatever else was logged that day.
const INJURY_DAYS = ['2026-07-12']

const lifting = {
  load: () => fetchJSON('/api/lifting', {}),
  show(panel, shares, tab) {
    const today = startOfToday()
    let workouts = 0
    let gymDays = 0
    for (const [date, share] of Object.entries(shares)) {
      if (parseDate(date) >= LIFTING_RESTART) {
        workouts += share
        gymDays++
      }
    }
    setStat(panel, 'workouts', Number(workouts.toFixed(2)))
    setStat(panel, 'gym-days', gymDays)
    setStat(panel, 'average', gymDays ? `${Math.round((workouts / gymDays) * 100)}%` : '—')
    const dayNumber = Math.round((today - LIFTING_RESTART) / 864e5) + 1
    // No all-time count: it only reached back to June 1, so "all time" said less than it claimed
    // (Mike, 2026-12-01).
    setStat(panel, 'since', `since ${shortDate(LIFTING_RESTART)} (day ${dayNumber})`)

    renderCalendar({
      tab, start: LIFTING_START, markers: [LIFTING_START, LIFTING_RESTART],
      cellClass(dateStr, isToday) {
        if (INJURY_DAYS.includes(dateStr)) return 'folded injury'
        if (shares[dateStr]) return LIFT_CLASS[shares[dateStr]]
        return isToday ? null : 'rest'
      },
    })
  },
}

// ---- Sax ----

// Practice is yes/no per day (one "Sax" Activities tag, Mike, 2026-12-01); the tab starts on the
// first day he logged it. Calendar only - Mike found the bar graph under it added nothing.
const sax = {
  load: () => fetchJSON('/api/sax', []),
  // Just one number: days practiced (Mike, 2026-12-01: last 7/30 days and days-since-last were
  // unnecessary).
  show(panel, days, tab) {
    const practiced = new Set(days)
    setStat(panel, 'days', days.length)
    if (!days.length) {
      document.getElementById('calendar').innerHTML = ''
      return
    }
    const first = parseDate(days[0])

    renderCalendar({
      tab, start: first, markers: [first],
      cellClass(dateStr, isToday) {
        if (practiced.has(dateStr)) return 'clean'
        return isToday ? null : 'rest'
      },
    })
  },
}

// ---- Posting ----

// Green on a day Mike posted at least one video on Instagram; from POSTING_START on, red on a day
// he didn't, since he's trying to post every day (Mike, 2026-12-01). Before it, a day without a
// post is plain gray. Today stays blank until he posts. No follower numbers up top (Mike,
// 2026-12-03: he just wants to see whether he posted); the per-platform chart sits behind a button.
const posting = {
  fullHistory: false,
  // Mike would rather not see the follower chart by default (2026-12-03); a button shows it.
  showFollowers: false,
  load: () => fetchJSON('/api/posting', { posted: {}, followers: [] }),
  show(panel, { posted, followers }, tab) {
    const today = startOfToday()
    const didPost = dateStr => Boolean(posted[dateStr])
    const stats = streakStats(dateStr => !didPost(dateStr), POSTING_START)
    // streakStats stops at yesterday because today is still pending; a post today extends it.
    const postedToday = didPost(formatDate(today))
    setStat(panel, 'current-streak', stats.current + (postedToday ? 1 : 0))
    setStat(panel, 'posted', stats.clean + (postedToday ? 1 : 0))
    setStat(panel, 'missed', stats.bad)

    const startStr = formatDate(POSTING_START)
    // Same calendar as the other tabs by default; "show full history" reaches back to the first
    // video (Mike, 2026-12-01: older posts hidden unless asked for).
    const firstPost = Object.keys(posted).sort()[0]
    const hasOlder = Boolean(firstPost) && parseDate(firstPost) < CALENDAR_START
    const historyStart = hasOlder && posting.fullHistory ? parseDate(firstPost) : CALENDAR_START
    const toggle = document.querySelector('#posting-history-toggle button')
    toggle.parentElement.hidden = !hasOlder
    toggle.textContent = posting.fullHistory ? 'hide older posts' : 'show full history'
    toggle.onclick = () => {
      posting.fullHistory = !posting.fullHistory
      posting.show(panel, { posted, followers }, tab)
    }
    renderCalendar({
      tab, start: historyStart, firstMonth: historyStart, markers: [POSTING_START],
      cellClass(dateStr, isToday) {
        if (didPost(dateStr)) return 'clean'
        if (isToday) return null
        return dateStr < startStr ? 'rest' : 'folded'
      },
    })

    const followersButton = document.querySelector('#followers-toggle button')
    const showFollowerChart = () => {
      followersButton.textContent = posting.showFollowers ? 'hide follower count' : 'show follower count'
      document.getElementById('followers-block').hidden = !posting.showFollowers
      // Drawn only once visible: Chart.js sizes itself from its container, which is 0x0 while hidden.
      if (posting.showFollowers) renderFollowerChart(followers)
    }
    followersButton.onclick = () => {
      posting.showFollowers = !posting.showFollowers
      showFollowerChart()
    }
    showFollowerChart()
  },
}

// Sub/follower count per platform, copied from the days-until-i-make-one-dollar-on-social-media
// site's growth chart (same Chart.js setup, colors, dashed YouTube total) because Mike wanted it to
// look the same (2026-12-01). This is the one chart not drawn by renderChart: it needs several
// series and a legend, which the shared SVG renderer doesn't do.
const FOLLOWER_SERIES = [
  { key: 'youtube', label: 'YouTube (Main)', color: '#ef4444' },
  { key: 'youtube2', label: 'YouTube (2nd Channel)', color: '#f97316' },
  { key: 'instagram', label: 'Instagram', color: '#eab308' },
  { key: 'tiktok', label: 'TikTok', color: '#38bdf8' },
]

function renderFollowerChart(followers) {
  const canvas = document.getElementById('followers-chart')
  if (typeof Chart === 'undefined' || !followers.length) return
  const byPlatform = {}
  for (const row of followers) (byPlatform[row.platform] ??= {})[row.date] = row.count
  const dates = [...new Set(followers.map(r => r.date))].sort()
  const line = (label, color, data, extra = {}) => ({
    label, data, borderColor: color, backgroundColor: color,
    spanGaps: true, tension: 0.2, pointRadius: 2, pointHitRadius: 15, ...extra,
  })
  const datasets = FOLLOWER_SERIES.filter(s => byPlatform[s.key])
    .map(s => line(s.label, s.color, dates.map(d => byPlatform[s.key][d] ?? null)))
  if (byPlatform.youtube || byPlatform.youtube2) {
    const main = byPlatform.youtube ?? {}, second = byPlatform.youtube2 ?? {}
    datasets.push(line('YouTube (Total)', '#a855f7', dates.map(d =>
      d in main || d in second ? (main[d] ?? 0) + (second[d] ?? 0) : null), { borderDash: [5, 5] }))
  }
  Chart.getChart(canvas)?.destroy() // switching tabs back redraws into the same canvas
  new Chart(canvas, {
    type: 'line',
    data: { labels: dates, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true, text: 'Sub / Follower Count', align: 'center', color: '#f8fafc',
          font: { size: 15, weight: '600' }, padding: { bottom: 16 },
        },
        legend: {
          position: 'bottom', align: 'center',
          labels: { color: '#f8fafc', boxWidth: 12, boxHeight: 12, padding: 16 },
        },
        tooltip: {
          backgroundColor: '#1e293b', titleColor: '#f8fafc', bodyColor: '#f8fafc',
          borderColor: '#334155', borderWidth: 1, cornerRadius: 8, padding: 10, boxPadding: 4,
          displayColors: true,
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
        y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
      },
    },
  })
}

// ---- Weight ----

const weight = {
  chartOnly: true,
  hasChart: true,
  load: () => fetchJSON('/api/weight', []),
  show(panel, raw) {
    if (!raw.length) {
      document.getElementById('chart').innerHTML = '<p class="loading">No weigh-ins found.</p>'
      return
    }
    const points = raw.map(p => ({ date: parseDate(p.date), value: p.weight }))
    const trend = rollingAverage(points, 7)
    document.getElementById('chart-note').textContent =
      'dots: weigh-ins · line: 7-day average · shaded: special events · red line: injury'
    renderRangeControls((range, onSelect) => {
      const from = range ? range.from : points[0].date
      const to = range ? range.to : startOfToday()
      const values = points.filter(p => p.date >= from && p.date <= to).map(p => p.value)
      if (!values.length) values.push(points[points.length - 1].value)
      renderChart({
        points, from, to, trend, events: eventsFor('weight'), injuries: INJURY_DAYS,
        yMin: Math.floor(Math.min(...values) - 1), yMax: Math.ceil(Math.max(...values) + 1),
        formatY: v => `${Number(v.toFixed(1))}`,
        onSelect: (a, b) => onSelect({ from: a, to: b }),
      })
    })
  },
}

// ---- Behavior score ----

// One number for how well Mike kept his habits over SCORE_DAYS days from SCORE_START (Mike,
// 2026-12-15). Four habits, weighted equally, each as a share of what was possible:
// - no gooning, sax practice and posting a video: every day.
// - lifting: WORKOUTS_PER_WEEK full workouts per week, weeks counted from SCORE_START (a Tuesday);
//   partial workouts count as their share, and extra workouts don't carry over to another week.
//   The last week is only 2 days long, so its target is scaled down to match.
// Internet and weight are left out on purpose: he's fine using the internet, and weight waits
// until his stomach infection has passed (he may add it later).
// Only finished days count (today is still pending), and a lifting week counts once it's over, so
// the score never drops for a workout he can still do this week.
function scoreWeeks() {
  const weeks = []
  for (let start = new Date(SCORE_START); start <= SCORE_END; start = daysBefore(start, -7)) {
    const end = daysBefore(start, -6) > SCORE_END ? new Date(SCORE_END) : daysBefore(start, -6)
    const days = Math.round((end - start) / 864e5) + 1
    weeks.push({ start, end, days, target: (WORKOUTS_PER_WEEK * days) / 7 })
  }
  return weeks
}

function percent(share) {
  return share === null ? '—' : `${Math.round(share * 100)}%`
}

const score = {
  noEvents: true, // Mike, 2026-12-15: no special-event legend or dots on this tab
  // Reuses the other tabs' loads, so switching between tabs doesn't fetch anything twice.
  load: () => Promise.all(['gooning', 'lifting', 'sax', 'posting'].map(name => (loads[name] ??= TABS[name].load()))),
  show(panel, [gooningEntries, liftShares, saxDays, { posted }]) {
    const today = startOfToday()
    const gooned = new Set(gooningEntries.filter(e => e.folded).map(e => e.date))
    const practiced = new Set(saxDays)
    const habits = dateStr => ({
      gooning: !gooned.has(dateStr), sax: practiced.has(dateStr), posting: Boolean(posted[dateStr]),
    })

    // Finished days in the run.
    const lastDay = daysBefore(today, 1) < SCORE_END ? daysBefore(today, 1) : SCORE_END
    const counts = { gooning: 0, sax: 0, posting: 0 }
    let daysDone = 0
    for (const d = new Date(SCORE_START); d <= lastDay; d.setDate(d.getDate() + 1)) {
      daysDone++
      const done = habits(formatDate(d))
      for (const name of Object.keys(counts)) if (done[name]) counts[name]++
    }

    const workoutsBetween = (from, to) => Object.entries(liftShares)
      .filter(([date]) => parseDate(date) >= from && parseDate(date) <= to)
      .reduce((sum, [, share]) => sum + share, 0)
    let liftEarned = 0, liftPossible = 0
    for (const week of scoreWeeks()) {
      const done = workoutsBetween(week.start, week.end)
      if (week.end < today) {
        liftEarned += Math.min(done, week.target)
        liftPossible += week.target
      }
    }

    const shares = {
      gooning: daysDone ? counts.gooning / daysDone : null,
      sax: daysDone ? counts.sax / daysDone : null,
      posting: daysDone ? counts.posting / daysDone : null,
      lifting: liftPossible ? liftEarned / liftPossible : null,
    }
    const counted = Object.values(shares).filter(v => v !== null)
    setStat(panel, 'score', counted.length ? percent(counted.reduce((a, b) => a + b, 0) / counted.length) : '—')
    setStat(panel, 'gooning', percent(shares.gooning))
    setStat(panel, 'lifting', percent(shares.lifting))
    setStat(panel, 'sax', percent(shares.sax))
    setStat(panel, 'posting', percent(shares.posting))

    // No line of text under the numbers (Mike, 2026-12-15): the calendar shows the run's start and
    // end, and how green it is shows how it's going.

    // Day colors show the three daily habits; lifting is weekly, so it's only in the hover text.
    const DAY_CLASS = ['folded', 'lift-2', 'lift-3', 'lift-4']
    const mark = ok => (ok ? '✓' : '✗')
    renderCalendar({
      tab: 'score', start: SCORE_START, end: SCORE_END, firstMonth: SCORE_START, lastMonth: SCORE_END,
      markers: [SCORE_START, SCORE_END], showEvents: false,
      cellClass(dateStr, isToday) {
        if (isToday) return null
        return DAY_CLASS[Object.values(habits(dateStr)).filter(Boolean).length]
      },
      tipFor(dateStr) {
        const done = habits(dateStr)
        const share = liftShares[dateStr]
        const lift = share ? ` · lifted ${{ 0.25: '¼', 0.5: '½', 0.75: '¾', 1: 'full' }[share] ?? share}` : ''
        return `no gooning ${mark(done.gooning)} · sax ${mark(done.sax)} · posted ${mark(done.posting)}${lift}`
      },
    })
  },
}

// ---- Tabs ----

const TABS = {
  gooning: cleanTracker({
    url: '/api/entries', start: GOONING_START, markers: [GOONING_START],
    isBad: e => e.folded, extraClass: e => (e.almost ? 'almost' : null),
  }),
  internet: cleanTracker({
    url: '/api/internet-entries', start: INTERNET_START, markers: [INTERNET_START, INTERNET_RESTART],
    isBad: e => e.relapsed,
  }),
  lifting,
  sax,
  posting,
  weight,
  score,
}
// Page heading and browser-tab title per tab (Mike, 2026-11-16).
const TITLES = {
  gooning: 'stop gooning',
  internet: 'quitting the internet',
  lifting: 'lifting tracker',
  sax: 'sax practice tracker',
  posting: 'posting every day',
  weight: 'weight tracker',
  score: 'behavior score',
}
// Each tab's data is fetched once, on first view; switching back redraws from the cache. Coming
// back to the browser tab after a while clears it (see the visibilitychange listener below).
const loads = {}

async function showTab() {
  const name = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'gooning'
  const tracker = TABS[name]
  document.querySelector('header h1').textContent = TITLES[name]
  document.title = TITLES[name]
  for (const link of document.querySelectorAll('.tabs a')) {
    link.classList.toggle('active', link.dataset.tab === name)
  }
  for (const tab of Object.keys(TABS)) {
    document.getElementById(`panel-${tab}`).hidden = tab !== name
  }
  document.getElementById('calendar').hidden = Boolean(tracker.chartOnly)
  document.getElementById('events-legend').hidden = Boolean(tracker.chartOnly || tracker.noEvents)
  document.getElementById('chart-block').hidden = !tracker.hasChart
  document.getElementById('posting-history-toggle').hidden = true // posting.show reveals it if needed
  document.getElementById('followers-toggle').hidden = name !== 'posting'
  document.getElementById('followers-block').hidden = name !== 'posting' || !posting.showFollowers
  document.getElementById('chart-note').textContent = ''
  document.getElementById('chart-hint').textContent = ''

  loads[name] ??= tracker.load()
  const data = await loads[name]
  // A quick second click could land before this one's data; only draw the tab still selected.
  if (location.hash.slice(1) === name || (name === 'gooning' && !TABS[location.hash.slice(1)])) {
    tracker.show(document.getElementById(`panel-${name}`), data, name)
  }
}

// Hovering a marked day shows its label right away in the page's own tooltip (the browser's
// `title` one is slow and plain - Mike, 2026-11-12), and lights up every day of the same event so
// the stretch reads as one thing. Delegated, since the calendar is rebuilt on every tab switch.
const tooltip = document.createElement('div')
tooltip.className = 'tooltip'
tooltip.hidden = true
document.body.appendChild(tooltip)

function hoverDay(e, on) {
  const cell = e.target.closest('.day-cell')
  if (!cell) return
  const id = cell.dataset.event
  if (id !== undefined) {
    for (const day of document.querySelectorAll(`.day-cell[data-event="${id}"]`)) {
      day.classList.toggle('event-hover', on)
    }
  }
  if (on && cell.dataset.tip) showTooltip(cell.dataset.tip, cell.getBoundingClientRect())
  else tooltip.hidden = true
}

// Shows the page tooltip centered just above `box` (a getBoundingClientRect), kept on screen.
function showTooltip(text, box) {
  tooltip.textContent = text
  tooltip.hidden = false
  const left = Math.min(Math.max(8, box.left + box.width / 2 - tooltip.offsetWidth / 2),
    document.documentElement.clientWidth - tooltip.offsetWidth - 8)
  tooltip.style.left = `${left + window.scrollX}px`
  tooltip.style.top = `${box.top + window.scrollY - tooltip.offsetHeight - 8}px`
}
const calendarEl = document.getElementById('calendar')
calendarEl.addEventListener('mouseover', e => hoverDay(e, true))
calendarEl.addEventListener('mouseout', e => hoverDay(e, false))

// A tab left open showed the data from when it was opened: Mike logged sax on the weekend in
// Notion, came back to the open page and saw those days missing until he refreshed (2026-12-07).
// Coming back to the page after a minute or more drops every tab's data and reloads the shown one.
let loadedAt = Date.now()
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || Date.now() - loadedAt < 60_000) return
  for (const name of Object.keys(loads)) delete loads[name]
  loadedAt = Date.now()
  showTab()
})

window.addEventListener('hashchange', showTab)
showTab()

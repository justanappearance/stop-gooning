const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December']
const DAY_HEADERS = ['Su','Mo','Tu','We','Th','Fr','Sa']

const GOONING_START = new Date(2026, 4, 6) // May 6, 2026
const INTERNET_START = new Date(2026, 5, 30) // June 30, 2026 - stats count from here
// Second internet start (Mike, 2026-11-12): marked on the calendar only; he didn't want separate stats.
const INTERNET_RESTART = new Date(2026, 9, 22) // October 22, 2026 - first clean day after Oct 13-21
// The day Mike set his social media goal (days-until-i-make-one-dollar-on-social-media's start,
// and when its daily follower counts begin). Posting is tracked from here.
const POSTING_START = new Date(2026, 6, 27) // July 27, 2026
const LIFTING_START = new Date(2026, 5, 1) // June 1, 2026 - first "Lifting" tag in the Energy Tracker
// Mike started logging partial workouts (1/4, 1/2, 3/4 Lifting) here; before it, every gym day
// was plain "Lifting", so the bar graph starts here.
const PARTIAL_LIFTING_START = new Date(2026, 10, 12) // November 12, 2026
// Lifting stats count from here (Mike, 2026-12-01: a new start date).
const LIFTING_RESTART = new Date(2026, 10, 23) // November 23, 2026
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
]

// Chart time frames; "all" starts at the chart's own first day.
const RANGES = [['All', null], ['1M', 30], ['3M', 91], ['1Y', 365]]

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
// leave it blank. `markers` are the start dates drawn in blue.
function renderCalendar({ tab, start, markers, cellClass }) {
  const container = document.getElementById('calendar')
  const today = startOfToday()
  const todayStr = formatDate(today)
  const markerStrs = new Set(markers.map(formatDate))
  const events = eventsFor(tab)
  container.innerHTML = ''

  for (let first = new Date(CALENDAR_START.getFullYear(), CALENDAR_START.getMonth(), 1); first <= today;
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
      const status = date < start || date > today ? null : cellClass(dateStr, isToday)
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
      if (cell.classList.contains('injury')) cell.dataset.tip = cell.dataset.tip ? `injury · ${cell.dataset.tip}` : 'injury'
      cell.innerHTML = `<span class="day-number">${day}</span>`
      gridEl.appendChild(cell)
    }
    monthEl.appendChild(gridEl)
    container.appendChild(monthEl)
  }
}

// ---- Chart ----

// One SVG for both chart types, over [from, today]. points: [{ date: Date, value }]; `trend`
// (same shape, optional) is drawn as a solid line over a line chart's faint day-to-day one.
// `events` are shaded as bands and `injuries` (date strings) drawn as red lines; hovering names them.
function renderChart({ points, from, kind, yMin, yMax, formatY, trend = [], events = [], injuries = [] }) {
  const W = 900, H = 260, left = 44, right = 12, top = 12, bottom = 28
  const last = startOfToday()
  const span = Math.max(1, Math.round((last - from) / 864e5))
  const x = d => left + ((d - from) / 864e5 / span) * (W - left - right)
  const y = v => top + (1 - (v - yMin) / (yMax - yMin)) * (H - top - bottom)
  const barWidth = Math.max(1.5, Math.min(24, (W - left - right) / (span + 1) - 1.5))

  const parts = []
  for (const tick of [yMin, (yMin + yMax) / 2, yMax]) {
    parts.push(`<line class="grid" x1="${left}" x2="${W - right}" y1="${y(tick)}" y2="${y(tick)}"/>`)
    parts.push(`<text class="axis" x="${left - 6}" y="${y(tick) + 4}" text-anchor="end">${formatY(tick)}</text>`)
  }
  // Weekly date labels for short ranges, month names for long ones.
  if (span <= 100) {
    for (let d = new Date(from); d <= last; d.setDate(d.getDate() + 7)) {
      parts.push(`<text class="axis" x="${x(d)}" y="${H - 8}" text-anchor="middle">${shortDate(d)}</text>`)
    }
  } else {
    for (let m = new Date(from.getFullYear(), from.getMonth() + 1, 1); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      parts.push(`<text class="axis" x="${x(m)}" y="${H - 8}" text-anchor="middle">${MONTH_NAMES[m.getMonth()].slice(0, 3)}</text>`)
    }
  }
  const fromStr = formatDate(from)
  const shownEvents = events.filter(e => e.end >= fromStr)
  for (const e of shownEvents) {
    const start = parseDate(e.start < fromStr ? fromStr : e.start)
    const end = parseDate(e.end)
    end.setDate(end.getDate() + 1) // shade through the end of the last day
    parts.push(`<rect class="event-band" x="${x(start)}" y="${top}" width="${Math.max(2, x(end) - x(start))}" height="${H - top - bottom}"/>`)
  }
  for (const day of injuries.filter(d => d >= fromStr)) {
    parts.push(`<line class="injury-line" x1="${x(parseDate(day))}" x2="${x(parseDate(day))}" y1="${top}" y2="${H - bottom}"/>`)
  }
  const visible = points.filter(p => p.date >= from)
  if (kind === 'bar') {
    for (const p of visible) {
      if (!p.value) continue
      parts.push(`<rect class="bar" x="${x(p.date) - barWidth / 2}" y="${y(p.value)}" width="${barWidth}" height="${y(yMin) - y(p.value)}"/>`)
    }
  } else {
    parts.push(`<polyline class="line${trend.length ? ' faint' : ''}" points="${visible.map(p => `${x(p.date)},${y(p.value)}`).join(' ')}"/>`)
    const trendVisible = trend.filter(p => p.date >= from)
    if (trendVisible.length) {
      parts.push(`<polyline class="trend" points="${trendVisible.map(p => `${x(p.date)},${y(p.value)}`).join(' ')}"/>`)
    }
    for (const p of visible) {
      parts.push(`<circle class="point" cx="${x(p.date)}" cy="${y(p.value)}" r="3"/>`)
    }
  }
  parts.push('<circle class="hover-dot" r="5" visibility="hidden"/><circle class="hover-dot trend-dot" r="5" visibility="hidden"/>')
  const chart = document.getElementById('chart')
  chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${parts.join('')}</svg>`

  // Hovering anywhere over the chart picks the nearest day and shows its numbers in the page
  // tooltip (Mike, 2026-11-12), so a point or the average line doesn't need to be hit exactly.
  const svg = chart.querySelector('svg')
  const [dot, trendDot] = svg.querySelectorAll('.hover-dot')
  const trendByTime = new Map(trend.map(p => [p.date.getTime(), p.value]))
  svg.onmousemove = e => {
    if (!visible.length) return
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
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

// Range buttons above the chart; draw(from) redraws it for the chosen time frame. Each chart keeps
// its own choice. Defaults (Mike, 2026-11-12): weight opens on All, lifting on the past month.
const selectedRange = { lifting: '1M', weight: 'All', sax: '1M', posting: 'All' }
function renderRangeTabs(chart, firstDay, draw) {
  const container = document.getElementById('range-tabs')
  const today = startOfToday()
  const fromFor = name => {
    const days = RANGES.find(([n]) => n === name)[1]
    return days === null ? firstDay : daysBefore(today, days - 1)
  }
  container.innerHTML = RANGES.map(([name]) =>
    `<button type="button" data-range="${name}" class="${name === selectedRange[chart] ? 'active' : ''}">${name}</button>`).join('')
  container.onclick = e => {
    const name = e.target.dataset.range
    if (!name) return
    selectedRange[chart] = name
    for (const b of container.children) b.classList.toggle('active', b.dataset.range === name)
    draw(fromFor(name))
  }
  draw(fromFor(selectedRange[chart]))
}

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
  hasChart: true,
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
    setStat(panel, 'all-time', Object.keys(shares).length)
    const dayNumber = Math.round((today - LIFTING_RESTART) / 864e5) + 1
    setStat(panel, 'since', `since ${shortDate(LIFTING_RESTART)} (day ${dayNumber}) · all time since ${shortDate(LIFTING_START)}`)

    renderCalendar({
      tab, start: LIFTING_START, markers: [LIFTING_START, LIFTING_RESTART],
      cellClass(dateStr, isToday) {
        if (INJURY_DAYS.includes(dateStr)) return 'folded injury'
        if (shares[dateStr]) return LIFT_CLASS[shares[dateStr]]
        return isToday ? null : 'rest'
      },
    })

    // Only from when partial workouts were first logged: before it every gym day was logged as a
    // full workout, so the bars would say nothing (Mike, 2026-11-12).
    const points = []
    for (const d = new Date(PARTIAL_LIFTING_START); d <= today; d.setDate(d.getDate() + 1)) {
      points.push({ date: new Date(d), value: shares[formatDate(d)] || 0 })
    }
    renderRangeTabs('lifting', PARTIAL_LIFTING_START, from => renderChart({
      points, from, kind: 'bar', yMin: 0, yMax: 1, formatY: v => `${Math.round(v * 100)}%`,
    }))
  },
}

// ---- Sax ----

// Practice is yes/no per day (one "Sax" Activities tag, Mike, 2026-12-01), so the tab starts on
// the first day he logged it and the bars are all one height: the graph shows *when*, not how much.
const sax = {
  hasChart: true,
  load: () => fetchJSON('/api/sax', []),
  show(panel, days, tab) {
    const today = startOfToday()
    const practiced = new Set(days)
    const countSince = n => days.filter(d => parseDate(d) > daysBefore(today, n)).length
    setStat(panel, 'days', days.length)
    setStat(panel, 'week', countSince(7))
    setStat(panel, 'month', countSince(30))
    if (!days.length) {
      setStat(panel, 'since', 'no "Sax" days logged in Notion yet')
      setStat(panel, 'last', '—')
      document.getElementById('calendar').innerHTML = ''
      document.getElementById('chart').innerHTML = ''
      return
    }
    const first = parseDate(days[0])
    const last = parseDate(days[days.length - 1])
    setStat(panel, 'last', Math.round((today - last) / 864e5))
    setStat(panel, 'since', `since ${shortDate(first)}`)

    renderCalendar({
      tab, start: first, markers: [first],
      cellClass(dateStr, isToday) {
        if (practiced.has(dateStr)) return 'clean'
        return isToday ? null : 'rest'
      },
    })

    const points = []
    for (const d = new Date(first); d <= today; d.setDate(d.getDate() + 1)) {
      points.push({ date: new Date(d), value: practiced.has(formatDate(d)) ? 1 : 0 })
    }
    renderRangeTabs('sax', first, from => renderChart({
      points, from, kind: 'bar', yMin: 0, yMax: 1,
      formatY: v => (v >= 1 ? 'yes' : v > 0 ? '' : 'no'),
    }))
  },
}

// ---- Posting ----

const PLATFORM_NAMES = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', youtube2: 'YouTube 2' }

// Green on a day Mike posted at least one video on Instagram, red on a day he didn't: he's trying
// to post every day (Mike, 2026-12-01). Today stays blank until he posts. The chart is his total
// followers across every platform, from the daily counts the social media site collects.
const posting = {
  hasChart: true,
  load: () => Promise.all([fetchJSON('/api/posts', {}), fetchJSON('/api/followers', [])]),
  show(panel, [posted, followers], tab) {
    const today = startOfToday()
    const didPost = dateStr => Boolean(posted[dateStr])
    const stats = streakStats(dateStr => !didPost(dateStr), POSTING_START)
    // streakStats stops at yesterday because today is still pending; a post today extends it.
    const postedToday = didPost(formatDate(today))
    setStat(panel, 'current-streak', stats.current + (postedToday ? 1 : 0))
    setStat(panel, 'posted', stats.clean + (postedToday ? 1 : 0))
    setStat(panel, 'missed', stats.bad)

    const latest = {}
    const totals = {}
    for (const row of followers) {
      latest[row.platform] = row.count
      totals[row.date] = (totals[row.date] ?? 0) + row.count
    }
    const total = Object.values(latest).reduce((a, b) => a + b, 0)
    setStat(panel, 'followers', total || '—')
    setStat(panel, 'since', `since ${shortDate(POSTING_START)} · ` +
      Object.entries(latest).map(([p, n]) => `${PLATFORM_NAMES[p] ?? p} ${n}`).join(' · '))

    renderCalendar({
      tab, start: POSTING_START, markers: [POSTING_START],
      cellClass(dateStr, isToday) {
        if (didPost(dateStr)) return 'clean'
        return isToday ? null : 'folded'
      },
    })

    const points = Object.entries(totals).map(([date, value]) => ({ date: parseDate(date), value }))
    if (!points.length) {
      document.getElementById('chart').innerHTML = '<p class="loading">No follower counts found.</p>'
      return
    }
    document.getElementById('chart-note').textContent = 'total followers across Instagram, TikTok and YouTube'
    renderRangeTabs('posting', points[0].date, from => {
      const values = points.filter(p => p.date >= from).map(p => p.value)
      if (!values.length) values.push(total)
      renderChart({
        points, from, kind: 'line', yMin: Math.floor(Math.min(...values) - 2), yMax: Math.ceil(Math.max(...values) + 2),
        formatY: v => `${Math.round(v)}`,
      })
    })
  },
}

// ---- Weight ----

function signed(n) {
  if (n === null) return '—'
  const rounded = Number(n.toFixed(1))
  return rounded > 0 ? `+${rounded}` : `${rounded}`
}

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
    const latest = points[points.length - 1]
    // Change against the most recent weigh-in at least N days before the latest one.
    const changeOver = days => {
      const earlier = points.filter(p => p.date <= daysBefore(latest.date, days)).pop()
      return earlier ? latest.value - earlier.value : null
    }
    setStat(panel, 'current', latest.value)
    setStat(panel, 'week', signed(changeOver(7)))
    setStat(panel, 'month', signed(changeOver(30)))
    setStat(panel, 'entries', points.length)

    const trend = rollingAverage(points, 7)
    document.getElementById('chart-note').textContent =
      'dots: weigh-ins · line: 7-day average · shaded: special events · red line: injury'
    renderRangeTabs('weight', points[0].date, from => {
      const values = points.filter(p => p.date >= from).map(p => p.value)
      if (!values.length) values.push(latest.value)
      renderChart({
        points, from, kind: 'line', trend, events: eventsFor('weight'), injuries: INJURY_DAYS,
        yMin: Math.floor(Math.min(...values) - 1), yMax: Math.ceil(Math.max(...values) + 1),
        formatY: v => `${Number(v.toFixed(1))}`,
      })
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
}
// Page heading and browser-tab title per tab (Mike, 2026-11-16).
const TITLES = {
  gooning: 'stop gooning',
  internet: 'quitting the internet',
  lifting: 'lifting tracker',
  sax: 'sax practice',
  posting: 'posting every day',
  weight: 'weight tracker',
}
// Each tab's data is fetched once, on first view; switching back redraws from the cache.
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
  document.getElementById('events-legend').hidden = Boolean(tracker.chartOnly)
  document.getElementById('chart-block').hidden = !tracker.hasChart
  document.getElementById('chart-note').textContent = ''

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

window.addEventListener('hashchange', showTab)
showTab()

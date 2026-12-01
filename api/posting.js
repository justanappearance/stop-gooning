import { selectRows } from '../lib/supabase.js'
import { cacheForMinutes } from '../lib/notion.js'

// Everything the posting tab shows, in one function (Vercel Hobby allows 12 per deployment):
// { posted: { "YYYY-MM-DD": videos that day }, followers: [{ platform, date, count }] }.
//
// posted: Mike's Instagram media list (he posts the same videos on TikTok, and Instagram is the
// one he cares about - Mike, 2026-12-01). Only VIDEO counts: reels are VIDEO; photo posts aren't
// what he's tracking. Days are Central time. The token is read from Supabase `platform_tokens`;
// only days-until-i-make-one-dollar-on-social-media's /api/collect refreshes it.
//
// followers: the daily counts that site's /api/collect writes to `platform_stats` (rows like
// `instagram_posts` are post counts, not followers, and are left out).
const FOLLOWER_PLATFORMS = ['instagram', 'tiktok', 'youtube', 'youtube2']

async function instagramVideoDays() {
  const [token] = await selectRows('platform_tokens', 'platform=eq.instagram&select=access_token')
  if (!token) throw new Error('No Instagram token in platform_tokens')
  const days = {}
  let url = `https://graph.instagram.com/me/media?fields=timestamp,media_type&limit=100&access_token=${token.access_token}`
  while (url) {
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`Instagram ${resp.status}: ${await resp.text()}`)
    const page = await resp.json()
    for (const media of page.data) {
      if (media.media_type !== 'VIDEO') continue
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(media.timestamp))
      days[day] = (days[day] ?? 0) + 1
    }
    url = page.paging?.next
  }
  return days
}

export default async function handler(req, res) {
  try {
    const [posted, followers] = await Promise.all([
      instagramVideoDays(),
      selectRows('platform_stats',
        `platform=in.(${FOLLOWER_PLATFORMS.join(',')})&select=platform,date,count&order=date.asc`),
    ])
    cacheForMinutes(res, 10)
    res.status(200).json({ posted, followers })
  } catch (e) {
    res.status(502).json({ error: e.message })
  }
}

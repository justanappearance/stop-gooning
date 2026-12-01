import { selectRows } from '../lib/supabase.js'
import { cacheForMinutes } from '../lib/notion.js'

// Days Mike posted a video, from Instagram's own list of his media (he posts the same videos on
// TikTok, and Instagram is the one he cares about - Mike, 2026-12-01). Only VIDEO counts: reels
// are VIDEO; photo posts aren't what he's tracking.
//
// The Instagram token is the one days-until-i-make-one-dollar-on-social-media stores in the
// shared Supabase `platform_tokens` table. That project's daily /api/collect cron refreshes it,
// so this only reads it; refreshing here too would race the owner.
// Returns { "YYYY-MM-DD": videos posted that day } in Central time.
export default async function handler(req, res) {
  try {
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
    cacheForMinutes(res, 10)
    res.status(200).json(days)
  } catch (e) {
    res.status(502).json({ error: e.message })
  }
}

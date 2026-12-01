import { selectRows } from '../lib/supabase.js'
import { cacheForMinutes } from '../lib/notion.js'

// Daily follower counts per platform, collected by days-until-i-make-one-dollar-on-social-media's
// cron into the shared `platform_stats` table (rows like `instagram_posts` are post counts, not
// followers, and are left out). Returns [{ platform, date, count }] oldest first.
const PLATFORMS = ['instagram', 'tiktok', 'youtube', 'youtube2']

export default async function handler(req, res) {
  try {
    const rows = await selectRows('platform_stats',
      `platform=in.(${PLATFORMS.join(',')})&select=platform,date,count&order=date.asc`)
    cacheForMinutes(res, 10)
    res.status(200).json(rows)
  } catch (e) {
    res.status(502).json({ error: e.message })
  }
}

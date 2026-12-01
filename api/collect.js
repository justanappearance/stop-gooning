import { fetchYoutubeStats } from '../lib/youtube.js'
import { fetchInstagramStats } from '../lib/instagram.js'
import { fetchTiktokStats } from '../lib/tiktok.js'
import { upsertStat } from '../lib/upsertStat.js'

const COLLECTORS = {
  youtube: () => fetchYoutubeStats(),
  youtube2: () => fetchYoutubeStats(process.env.YOUTUBE_CHANNEL_HANDLE_2),
  instagram: fetchInstagramStats,
  tiktok: fetchTiktokStats,
}

export default async function handler(req, res) {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const results = {}

  for (const [platform, fetchStats] of Object.entries(COLLECTORS)) {
    try {
      const { count, postCount } = await fetchStats()
      await upsertStat(platform, count)
      await upsertStat(`${platform}_posts`, postCount)
      results[platform] = { ok: true, count, postCount }
    } catch (e) {
      results[platform] = { ok: false, error: e.message }
    }
  }

  res.status(200).json(results)
}

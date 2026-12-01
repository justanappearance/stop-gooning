export async function fetchYoutubeStats(handle = process.env.YOUTUBE_CHANNEL_HANDLE) {
  const url = new URL('https://www.googleapis.com/youtube/v3/channels')
  url.searchParams.set('part', 'statistics')
  url.searchParams.set('forHandle', handle)
  url.searchParams.set('key', process.env.YOUTUBE_API_KEY)

  const resp = await fetch(url)
  if (!resp.ok) {
    throw new Error(`YouTube API error: ${resp.status} ${await resp.text()}`)
  }

  const data = await resp.json()
  const channel = data.items?.[0]
  if (!channel) {
    throw new Error(`YouTube API returned no channel for handle ${handle}`)
  }

  return {
    count: Number(channel.statistics.subscriberCount),
    postCount: Number(channel.statistics.videoCount),
  }
}

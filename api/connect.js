import instagramAuthorize from '../lib/connect/instagram-authorize.js'
import instagramCallback from '../lib/connect/instagram-callback.js'
import tiktokAuthorize from '../lib/connect/tiktok-authorize.js'
import tiktokCallback from '../lib/connect/tiktok-callback.js'

// The four Instagram/TikTok OAuth steps in one function: Vercel's Hobby plan allows 12
// functions per deployment, and these run once a year at most. vercel.json rewrites
// /api/<route> here, so the redirect URLs registered with Meta and TikTok keep their own paths.
const ROUTES = {
  'instagram-authorize': instagramAuthorize,
  'instagram-callback': instagramCallback,
  'tiktok-authorize': tiktokAuthorize,
  'tiktok-callback': tiktokCallback,
}

export default function handler(req, res) {
  const route = ROUTES[req.query.route]
  if (!route) return res.status(404).send('Unknown route')
  return route(req, res)
}

// OAuth redirect URLs for reconnecting Instagram or TikTok. Each must also be listed in that
// platform's developer app (Meta: Instagram business login settings; TikTok: Login Kit), or the
// login is refused. Fixed to this site since the old social media site was folded in here.
export const INSTAGRAM_REDIRECT_URI = 'https://stop-gooning.vercel.app/api/instagram-callback'
export const TIKTOK_REDIRECT_URI = 'https://stop-gooning.vercel.app/api/tiktok-callback'

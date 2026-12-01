import { ENERGY_TRACKER_ID, cacheForMinutes, queryAll, rowDate } from '../lib/notion.js'

// Days Mike practiced saxophone: any Energy Tracker row whose Activities include a tag with "sax"
// in its name. The tag names are read from the database itself instead of hard-coded, because a
// Notion filter needs the exact name and a rename or a variant ("Sax", "1/2 Sax") shouldn't
// silently empty the tab. Read live like lifting; returns ["YYYY-MM-DD", ...] sorted.
export default async function handler(req, res) {
  let rows
  try {
    const db = await notionDatabase(ENERGY_TRACKER_ID)
    const names = db.properties.Activities.multi_select.options
      .map(option => option.name)
      .filter(name => /sax/i.test(name))
    if (!names.length) return res.status(200).json([])
    rows = await queryAll(ENERGY_TRACKER_ID, {
      or: names.map(name => ({ property: 'Activities', multi_select: { contains: name } })),
    })
  } catch (e) {
    return res.status(502).json({ error: e.message })
  }

  const days = [...new Set(rows.map(rowDate).filter(Boolean))].sort()
  cacheForMinutes(res, 10)
  res.status(200).json(days)
}

async function notionDatabase(id) {
  const resp = await fetch(`https://api.notion.com/v1/databases/${id}`, {
    headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28' },
  })
  if (!resp.ok) throw new Error(`Notion ${resp.status}: ${await resp.text()}`)
  return resp.json()
}

// Read-only Supabase REST helper for the tables this site borrows from the shared project.
export async function selectRows(table, query) {
  const resp = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  })
  if (!resp.ok) throw new Error(`Supabase ${table} ${resp.status}: ${await resp.text()}`)
  return resp.json()
}

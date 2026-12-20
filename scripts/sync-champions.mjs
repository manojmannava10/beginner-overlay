// Refreshes data/champion-index.json from Data Dragon (Riot's official static data) and lists
// champions that still need a card in data/champions/. Run with `npm run sync:champions`.
//
// The index maps the numeric champion keys used by the League client (champ select, gameflow)
// and the display names used in game to our Data Dragon ids. It's bundled with the app, so the
// app never needs to download it at runtime.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const getJson = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`)
  return res.json()
}

const [patch] = await getJson('https://ddragon.leagueoflegends.com/api/versions.json')
const { data } = await getJson(`https://ddragon.leagueoflegends.com/cdn/${patch}/data/en_US/champion.json`)
const champions = Object.values(data)
  .map((c) => ({ id: c.id, key: Number(c.key), name: c.name }))
  .sort((a, b) => a.id.localeCompare(b.id))

// One champion per line keeps diffs readable when Riot adds a champion.
const lines = champions.map((c) => `    ${JSON.stringify(c)}`).join(',\n')
writeFileSync(
  join(root, 'data', 'champion-index.json'),
  `{\n  "patch": ${JSON.stringify(patch)},\n  "champions": [\n${lines}\n  ]\n}\n`
)
console.log(`Wrote data/champion-index.json: ${champions.length} champions, patch ${patch}`)

const missing = champions.filter((c) => !existsSync(join(root, 'data', 'champions', `${c.id}.json`)))
if (missing.length) {
  console.log(`\nChampions without a card yet (${missing.length}): ${missing.map((c) => c.id).join(', ')}`)
  console.log('Add data/champions/<id>.json for each, then run npm run validate:data.')
}

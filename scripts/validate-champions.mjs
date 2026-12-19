// Checks every /data/champions/*.json file against the ChampionInfo schema
// (src/shared/types.ts). Run with `npm run validate:data`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..', 'data', 'champions')
const FIELDS = ['id', 'name', 'summary', 'abilities', 'tipsAgainst', 'watchOutFor', 'tipsWith', 'howToPlay']
const text = (v) => typeof v === 'string' && v.trim().length > 0
const list = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(text)

let problems = 0
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const errors = []
  let c
  try {
    c = JSON.parse(readFileSync(join(dir, file), 'utf8'))
  } catch (error) {
    errors.push(`invalid JSON: ${error.message}`)
  }
  if (c) {
    if (file !== `${c.id}.json`) errors.push('file name must be <id>.json')
    for (const k of ['id', 'name', 'summary']) if (!text(c[k])) errors.push(k)
    for (const k of ['passive', 'q', 'w', 'e', 'r']) if (!text(c.abilities?.[k])) errors.push(`abilities.${k}`)
    if (!list(c.tipsAgainst, 2, 3)) errors.push('tipsAgainst (2–3)')
    if (!list(c.watchOutFor, 1, 3)) errors.push('watchOutFor (1–3)')
    if (!list(c.tipsWith, 1, 2)) errors.push('tipsWith (1–2)')
    if (!text(c.howToPlay?.combo)) errors.push('howToPlay.combo')
    if (!list(c.howToPlay?.basics, 2, 3)) errors.push('howToPlay.basics (2–3)')
    const unknown = Object.keys(c).filter((k) => !FIELDS.includes(k))
    if (unknown.length) errors.push(`unknown fields: ${unknown.join(', ')}`)
  }
  console.log(`${errors.length ? '✖' : '✔'} ${file}${errors.length ? `  → ${errors.join('; ')}` : ''}`)
  problems += errors.length
}
if (problems) {
  console.error(`\n${problems} problem(s) found.`)
  process.exit(1)
}

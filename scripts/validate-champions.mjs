// Checks every /data/champions/*.json file against the ChampionInfo schema
// (src/shared/types.ts). Run with `npm run validate:data`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { richTextErrors } from '../src/shared/effects.ts'

const dir = join(import.meta.dirname, '..', 'data', 'champions')
const FIELDS = ['id', 'name', 'summary', 'abilities', 'tipsAgainst', 'watchOutFor', 'tipsWith', 'howToPlay']
const text = (v) => typeof v === 'string' && v.trim().length > 0
const list = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(text)

// data/champion-index.json (from `npm run sync:champions`) lists every champion in the game.
const index = JSON.parse(readFileSync(join(dir, '..', 'champion-index.json'), 'utf8'))
const indexById = new Map(index.champions.map((c) => [c.id, c]))

// Tips are suggestions, not orders (COMPLIANCE.md: don't dictate decisions). A sentence in a tip
// may not start with a bare command like "Stand…" or "Don't…", or say "always", "never", or "must".
// "Try…" is allowed. See data/champions/STYLE.md.
const COMMANDS = new Set(
  `aim attack avoid back be block buy cast charge chase collect count dash dive do don't dodge drag
   engage farm fight finish flash focus follow free gank get go grab hide hit hold hunt jump keep kill
   land last-hit leave let link make move pick place play poke press pull push put roam roll root run
   save shield sidestep spam spread stack stand start stay step stop stun swap switch take tell throw
   turn use wait walk ward watch weave`.split(/\s+/)
)
const ABSOLUTES = /\b(always|never|must)\b/i
function toneErrors(text) {
  const errors = []
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const first = sentence.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z'-]/g, '')
    if (first && COMMANDS.has(first)) errors.push(`starts with a command ("${sentence.trim().slice(0, 40)}…")`)
  }
  if (ABSOLUTES.test(text)) errors.push(`absolute wording ("${ABSOLUTES.exec(text)[0]}")`)
  return errors
}

let problems = 0
const seen = new Set()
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
    seen.add(c.id)
    const indexed = indexById.get(c.id)
    if (!indexed) errors.push('id not in data/champion-index.json (not a Data Dragon id?)')
    else if (indexed.name !== c.name) errors.push(`name should be "${indexed.name}"`)
    for (const k of ['id', 'name', 'summary']) if (!text(c[k])) errors.push(k)
    for (const k of ['passive', 'q', 'w', 'e', 'r']) if (!text(c.abilities?.[k])) errors.push(`abilities.${k}`)
    if (!list(c.tipsAgainst, 2, 3)) errors.push('tipsAgainst (2–3)')
    if (!list(c.watchOutFor, 1, 3)) errors.push('watchOutFor (1–3)')
    if (!list(c.tipsWith, 1, 2)) errors.push('tipsWith (1–2)')
    if (!text(c.howToPlay?.combo)) errors.push('howToPlay.combo')
    if (!list(c.howToPlay?.basics, 2, 3)) errors.push('howToPlay.basics (2–3)')
    const tips = [...(c.tipsAgainst ?? []), ...(c.watchOutFor ?? []), ...(c.tipsWith ?? []), ...(c.howToPlay?.basics ?? [])]
    for (const tip of tips) for (const e of toneErrors(tip)) errors.push(`tone: ${e}`)
    const allText = [c.summary, ...Object.values(c.abilities ?? {}), ...tips, c.howToPlay?.combo]
    for (const text of allText.filter((t) => typeof t === 'string')) {
      for (const e of richTextErrors(text)) errors.push(`markup: ${e}`)
    }
    const unknown = Object.keys(c).filter((k) => !FIELDS.includes(k))
    if (unknown.length) errors.push(`unknown fields: ${unknown.join(', ')}`)
  }
  console.log(`${errors.length ? '✖' : '✔'} ${file}${errors.length ? `  → ${errors.join('; ')}` : ''}`)
  problems += errors.length
}
const missing = index.champions.filter((c) => !seen.has(c.id))
if (missing.length) {
  console.log(`✖ no card yet for: ${missing.map((c) => c.id).join(', ')}`)
  problems += missing.length
}
if (problems) {
  console.error(`\n${problems} problem(s) found.`)
  process.exit(1)
}

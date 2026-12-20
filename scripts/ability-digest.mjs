// Prints each champion's abilities as Riot's official tooltip text (Data Dragon) with the numbers
// filled in from the game files (CommunityDragon), for writing and checking the cards'
// percentages after a patch. See COMPLIANCE.md ("Ability numbers").
//
//   node scripts/ability-digest.mjs                 → every champion
//   node scripts/ability-digest.mjs Nasus Lux       → just these
//   node scripts/ability-digest.mjs --out file.txt  → write to a file instead of stdout
//
// Effects are shown as [category: text], e.g. [status: Slowing] or [magicDamage: 80 magic damage].
// Per-rank values are joined with "/" (rank 1/2/3/4/5). "?" means the script couldn't work a value
// out; look it up in game. Downloads are cached in node_modules/.cache/ability-digest.
//
// This is a developer tool only. The app never downloads anything from CommunityDragon.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const cacheDir = join(root, 'node_modules', '.cache', 'ability-digest')
mkdirSync(cacheDir, { recursive: true })

const args = process.argv.slice(2)
const outIndex = args.indexOf('--out')
const outFile = outIndex >= 0 ? args.splice(outIndex, 2)[1] : null
const only = new Set(args)

const index = JSON.parse(readFileSync(join(root, 'data', 'champion-index.json'), 'utf8'))
const patch = index.patch // e.g. 16.24.1
const cdPatch = patch.split('.').slice(0, 2).join('.') // CommunityDragon uses 16.24

async function cachedJson(url, file) {
  const path = join(cacheDir, file)
  if (existsSync(path)) return JSON.parse(readFileSync(path, 'utf8'))
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`)
  const text = await res.text()
  writeFileSync(path, text)
  return JSON.parse(text)
}

const full = await cachedJson(
  `https://ddragon.leagueoflegends.com/cdn/${patch}/data/en_US/championFull.json`,
  `ddragon-${patch}-championFull.json`
)

async function gameData(id) {
  const name = id.toLowerCase()
  for (const version of [cdPatch, 'latest']) {
    try {
      return await cachedJson(
        `https://raw.communitydragon.org/${version}/game/data/characters/${name}/${name}.bin.json`,
        `cdragon-${version}-${name}.json`
      )
    } catch {
      // try the next version
    }
  }
  return null
}

const fmt = (n) => String(Math.round(n * 100) / 100)
/** Rank values → "35" if all equal, else "20/30/40/50/60". */
function ranks(values, maxRank) {
  const v = values.slice(1, maxRank + 1)
  return v.every((x) => x === v[0]) ? fmt(v[0]) : v.map(fmt).join('/')
}

const STATS = { 0: 'AP', 1: 'armor', 2: 'AD', 4: 'attack speed', 5: 'MR', 6: 'move speed', 7: 'crit', 11: 'max health', 12: 'max mana' }

function makeResolver(spell, maxRank) {
  const values = new Map((spell?.DataValues ?? spell?.mDataValues ?? []).map((d) => [(d.name ?? d.mName).toLowerCase(), d.values ?? d.mValues]))
  const calcs = new Map(Object.entries(spell?.mSpellCalculations ?? {}).map(([k, v]) => [k.toLowerCase(), v]))

  function part(p) {
    switch (p?.__type) {
      case 'NamedDataValueCalculationPart': {
        const v = values.get(String(p.mDataValue).toLowerCase())
        return v ? { values: v } : null
      }
      case 'NumberCalculationPart':
        return { values: Array(7).fill(p.mNumber ?? 0) }
      case 'StatByCoefficientCalculationPart':
        return { text: `${fmt((p.mCoefficient ?? 0) * 100)}% ${STATS[p.mStat ?? 0] ?? 'stat'}` }
      case 'StatByNamedDataValueCalculationPart': {
        const v = values.get(String(p.mDataValue).toLowerCase())
        return v ? { text: `${ranks(v.map((x) => x * 100), maxRank)}% ${STATS[p.mStat ?? 0] ?? 'stat'}` } : null
      }
      case 'ProductOfSubPartsCalculationPart': {
        const a = part(p.mPart1)
        const b = part(p.mPart2)
        return a?.values && b?.values ? { values: a.values.map((x, i) => x * b.values[i]) } : null
      }
      default:
        return null
    }
  }

  function calc(name) {
    const c = calcs.get(name)
    if (!c || !Array.isArray(c.mFormulaParts)) return null
    let sum = Array(7).fill(0)
    const extras = []
    for (const p of c.mFormulaParts) {
      const r = part(p)
      if (!r) return null
      if (r.values) sum = sum.map((x, i) => x + r.values[i])
      if (r.text) extras.push(r.text)
    }
    const mult = c.mMultiplier ? part(c.mMultiplier) : null
    if (mult?.values) sum = sum.map((x, i) => x * mult.values[i])
    const pct = c.mDisplayAsPercent
    const base = ranks(sum.map((x) => (pct ? x * 100 : x)), maxRank) + (pct ? '%' : '')
    return extras.length ? `${base} (+${extras.join(' +')})` : base
  }

  return (expr) => {
    const m = /^\s*([\w.]+)\s*(?:\*\s*([\d.]+))?\s*$/.exec(expr)
    if (!m) return '?'
    const name = m[1].toLowerCase()
    const factor = m[2] ? Number(m[2]) : 1
    if (name === 'spellmodifierdescriptionappend') return ''
    const v = values.get(name)
    if (v) return ranks(v.map((x) => x * factor), maxRank)
    return calc(name) ?? '?'
  }
}

function render(text, resolve) {
  return text
    .replace(/\{\{([^}]*)\}\}/g, (_, expr) => resolve(expr))
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<(\w+)>([^<]*)<\/\1>/g, (_, tag, inner) => (['li', 'rules', 'i', 'b'].includes(tag) ? inner : `[${tag}: ${inner}]`))
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const lines = [`# Ability digest, patch ${patch} (text: Data Dragon, numbers: CommunityDragon ${cdPatch})`, '']
for (const { id } of index.champions) {
  if (only.size && !only.has(id)) continue
  const champ = full.data[id]
  const data = await gameData(id)
  const entries = data ? Object.entries(data).filter(([, v]) => v && typeof v === 'object' && v.mSpell) : []
  const spellData = (spellId) =>
    entries.find(([k]) => k.toLowerCase().endsWith(`/${spellId.toLowerCase()}`))?.[1]?.mSpell ?? null

  lines.push(`## ${id}${data ? '' : '  (no game data found)'}`)
  lines.push(`P ${champ.passive.name}: ${render(champ.passive.description, () => '?')}`)
  champ.spells.forEach((s, i) => {
    const resolve = makeResolver(spellData(s.id), s.maxrank)
    lines.push(`${'QWER'[i]} ${s.name}: ${render(s.tooltip, resolve)}`)
  })
  lines.push('')
}

const output = lines.join('\n')
if (outFile) writeFileSync(outFile, output)
else console.log(output)

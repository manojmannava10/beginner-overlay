/**
 * Effects that card text can mark up, with a one-line beginner explanation shown on hover.
 *
 * Markup in champion JSON: [[key]] or [[key|shown text]], e.g.
 *   "[[stun|Stuns]] the first champion hit for 1.5 seconds and [[magic|deals magic damage]]."
 * The shown text is underlined and colored by category (colors follow the game's tooltip colors;
 * see the --fx-* variables in styles.css).
 *
 * Pure module (no imports), so scripts/validate-champions.mjs and tests can use it.
 */

export type EffectCategory =
  | 'cc' // crowd control: stops or limits what a champion can do
  | 'physical'
  | 'magic'
  | 'true'
  | 'heal'
  | 'shield'
  | 'speed'
  | 'attackSpeed'
  | 'stealth'
  | 'defense'
  | 'special'

export interface EffectInfo {
  name: string
  category: EffectCategory
  summary: string
}

export const EFFECTS = {
  // Crowd control
  stun: { name: 'Stun', category: 'cc', summary: "Can't move, attack, or use abilities until it ends." },
  root: { name: 'Root', category: 'cc', summary: "Can't move or dash, but can still attack and use most abilities." },
  slow: { name: 'Slow', category: 'cc', summary: 'Moves slower for a while. The % is how much speed is lost.' },
  knockup: { name: 'Knock-up', category: 'cc', summary: "Thrown into the air: can't move, attack, or use abilities until landing." },
  knockback: { name: 'Knock-back', category: 'cc', summary: "Pushed in a direction and can't act while flying." },
  pull: { name: 'Pull', category: 'cc', summary: "Dragged toward the caster and can't act while being pulled." },
  silence: { name: 'Silence', category: 'cc', summary: "Can't use abilities, but can still move and attack." },
  fear: { name: 'Fear', category: 'cc', summary: "Runs away from the caster and can't attack or use abilities." },
  charm: { name: 'Charm', category: 'cc', summary: "Walks helplessly toward the caster and can't attack or use abilities." },
  taunt: { name: 'Taunt', category: 'cc', summary: 'Forced to walk at and attack the caster.' },
  sleep: { name: 'Sleep', category: 'cc', summary: "Can't do anything. Taking damage wakes them up (often with extra damage)." },
  drowsy: { name: 'Drowsy', category: 'cc', summary: 'Slowed and about to fall asleep.' },
  suppress: { name: 'Suppression', category: 'cc', summary: "Completely held in place. Only a few items and spells can remove it." },
  blind: { name: 'Blind', category: 'cc', summary: 'Basic attacks miss. Abilities still work.' },
  ground: { name: 'Grounded', category: 'cc', summary: "Can't dash, jump, or blink, but can still walk." },
  polymorph: { name: 'Polymorph', category: 'cc', summary: "Turned into a harmless critter: can't attack or use abilities." },
  disarm: { name: 'Disarm', category: 'cc', summary: "Can't basic attack." },
  nearsight: { name: 'Nearsight', category: 'cc', summary: "Can only see a short distance, so allies' vision doesn't help." },
  berserk: { name: 'Berserk', category: 'cc', summary: 'Loses control and attacks the nearest unit, even allies.' },
  stasis: { name: 'Stasis', category: 'cc', summary: "Frozen in place: can't act, but also can't be hurt or targeted." },

  // Damage
  physical: { name: 'Physical damage', category: 'physical', summary: 'Damage reduced by armor.' },
  magic: { name: 'Magic damage', category: 'magic', summary: 'Damage reduced by magic resist.' },
  true: { name: 'True damage', category: 'true', summary: 'Damage that ignores armor and magic resist.' },
  execute: { name: 'Execute', category: 'true', summary: 'Instantly kills a target that is low enough on health.' },

  // Healing and shields
  heal: { name: 'Heal', category: 'heal', summary: 'Restores health.' },
  lifesteal: { name: 'Life steal', category: 'heal', summary: 'Heals for part of the damage dealt.' },
  shield: { name: 'Shield', category: 'shield', summary: 'Temporary extra health that blocks damage until it breaks or fades.' },
  grievous: { name: 'Grievous Wounds', category: 'special', summary: 'Healing received is reduced while it lasts.' },

  // Speed
  movespeed: { name: 'Move speed', category: 'speed', summary: 'Walks faster for a while.' },
  attackspeed: { name: 'Attack speed', category: 'attackSpeed', summary: 'Basic attacks come out faster.' },
  dash: { name: 'Dash', category: 'speed', summary: 'A quick move to a spot. Can be stopped by some crowd control.' },
  blink: { name: 'Blink', category: 'speed', summary: 'Instantly teleports a short distance, even over walls.' },

  // Vision and targeting
  invisible: { name: 'Invisible', category: 'stealth', summary: "Can't be seen unless revealed (Control Wards and Oracle Lens can help)." },
  camouflage: { name: 'Camouflage', category: 'stealth', summary: 'Hidden from a distance; enemies see them when close.' },
  reveal: { name: 'Reveal', category: 'stealth', summary: 'Shows the target, even in bushes or while invisible.' },
  untargetable: { name: 'Untargetable', category: 'special', summary: "Can't be clicked or targeted by spells for a moment." },
  invulnerable: { name: 'Invulnerable', category: 'special', summary: "Takes no damage while it lasts." },
  spellshield: { name: 'Spell shield', category: 'special', summary: "Blocks the next enemy ability's effects." },
  unstoppable: { name: 'Unstoppable', category: 'special', summary: 'Ignores crowd control (stuns, slows, and so on) while it lasts.' },
  cleanse: { name: 'Cleanse', category: 'special', summary: 'Removes crowd control like stuns and slows.' },
  revive: { name: 'Revive', category: 'special', summary: 'Comes back to life (or avoids dying) once.' },

  // Defense and stats
  damagereduction: { name: 'Damage reduction', category: 'defense', summary: 'Takes less damage from hits while it lasts.' },
  armorshred: { name: 'Armor reduction', category: 'defense', summary: 'Lowers armor, so physical damage hurts more.' },
  mrshred: { name: 'Magic resist reduction', category: 'defense', summary: 'Lowers magic resist, so magic damage hurts more.' },
  resists: { name: 'Armor and magic resist', category: 'defense', summary: 'Armor lowers physical damage; magic resist lowers magic damage.' },
  tenacity: { name: 'Tenacity', category: 'defense', summary: 'Crowd control on them wears off faster.' }
} as const satisfies Record<string, EffectInfo>

export type EffectKey = keyof typeof EFFECTS

export function isEffectKey(key: string): key is EffectKey {
  return Object.prototype.hasOwnProperty.call(EFFECTS, key)
}

export type RichPart = { text: string; effect?: EffectKey }

const MARKUP = /\[\[([a-z]+)(?:\|([^\]]+))?\]\]/g

/** Splits marked-up text into plain and effect parts. Unknown keys render as plain text. */
export function parseRichText(source: string): RichPart[] {
  const parts: RichPart[] = []
  let last = 0
  for (const m of source.matchAll(MARKUP)) {
    if (m.index > last) parts.push({ text: source.slice(last, m.index) })
    const key = m[1]
    if (isEffectKey(key)) parts.push({ text: m[2] ?? EFFECTS[key].name.toLowerCase(), effect: key })
    else parts.push({ text: m[2] ?? key })
    last = m.index + m[0].length
  }
  if (last < source.length) parts.push({ text: source.slice(last) })
  return parts
}

/** Problems with the markup in one string (for the data validator). */
export function richTextErrors(source: string): string[] {
  const errors: string[] = []
  for (const m of source.matchAll(MARKUP)) {
    if (!isEffectKey(m[1])) errors.push(`unknown effect "${m[1]}"`)
  }
  const leftover = source.replace(MARKUP, '')
  if (leftover.includes('[[') || leftover.includes(']]')) errors.push('broken [[effect|text]] markup')
  return errors
}

export function plainText(source: string): string {
  return parseRichText(source)
    .map((p) => p.text)
    .join('')
}

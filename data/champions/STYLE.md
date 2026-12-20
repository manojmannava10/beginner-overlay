# Writing champion cards

One file per champion: `<DataDragonId>.json` (schema: `ChampionInfo` in `src/shared/types.ts`).
Run `npm run validate:data` after editing; it checks the fields, the effect markup, and the tone.

## Tone: helpful tips, not orders

Riot's policy doesn't allow apps to dictate decisions, and new players learn better from
suggestions anyway. So tips explain *why* something tends to work and leave the choice to the player.

| Instead of | Write |
|---|---|
| Stand behind your minions. | Standing behind your minions can block his hook (Q). |
| Don't fight him at level 6. | His ultimate makes him much stronger from level 6, so fights there tend to go his way. |
| Always save W for his ultimate. | W is often most useful when saved for the enemy's big damage. |

- No sentence in a tip may start with a bare command ("Stand…", "Use…", "Don't…"). "Try…" is fine.
- No "always", "never", or "must".
- No item names: the cards are static, and builds are the player's choice.
- Plain words. Write for someone in their first weeks of playing.

## Abilities: effects and numbers

Mark every effect with `[[key|shown text]]` (or `[[key]]` to show the effect's own name). The
keys, colors, and hover explanations are in `src/shared/effects.ts`. Examples:

    "Throws a ball of light that [[root|roots]] the first two enemies for 2 seconds and deals [[magic|magic damage]]."
    "Gains [[movespeed|35% move speed]] and his next attack [[silence|silences]] for 1.5 seconds."

Numbers worth showing: slow, speed, damage reduction, healing, and execute **percentages**, and
crowd-control **durations**. Skip flat damage numbers (they change a lot and depend on items).
When a value grows with the ability's rank, write the range from first to max rank: `25–45%`.

Take numbers from the current patch:

    node scripts/ability-digest.mjs Garen Lux     # Riot's ability text with the numbers filled in

The digest's text comes from Data Dragon and its numbers from CommunityDragon (game files). Check
them again after a patch changes a champion.

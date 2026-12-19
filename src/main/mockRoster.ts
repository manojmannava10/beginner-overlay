import type { Roster } from '@shared/types'

/**
 * MOCK roster for the proof of concept. Ids match /data/champions/<id>.json
 * and Data Dragon champion ids.
 *
 * TODO: replace with real rosters (League Client API in champ select / loading,
 * Live Client Data `playerlist` in game).
 */
export const MOCK_ROSTER: Roster = {
  self: 'Garen',
  allies: ['Lux', 'MissFortune', 'Amumu', 'Malphite'],
  enemies: ['Ahri', 'Darius', 'Jinx', 'LeeSin', 'Leona']
}

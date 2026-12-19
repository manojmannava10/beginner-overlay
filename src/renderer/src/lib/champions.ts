import type { ChampionInfo } from '@shared/types'

// Static champion data, bundled at build time from /data/champions/*.json.
const modules = import.meta.glob<ChampionInfo>('../../../../data/champions/*.json', {
  eager: true,
  import: 'default'
})

const byId = new Map<string, ChampionInfo>(
  Object.values(modules).map((champion) => [champion.id, champion])
)

export function getChampion(id: string): ChampionInfo | undefined {
  return byId.get(id)
}

/** Readable name even when we have no data file for this champion yet. */
export function championName(id: string): string {
  return byId.get(id)?.name ?? id
}

// Pure parsing of League Client API and Live Client Data API responses. No Electron or network
// imports, so it runs under `node --test` (type-only imports from @shared).
import type { Roster } from '@shared/types'

/**
 * COMPLIANCE: these functions read only what the panel needs: which champion each player is on,
 * which team they're on, and which one is you. Names, items, levels, scores, and everything else
 * in these responses are ignored and never stored.
 */

export interface ChampionIndexEntry {
  id: string
  key: number
  name: string
}

export interface ChampionLookup {
  /** Numeric champion key from the League client (0 or unknown → null). */
  byKey(key: unknown): string | null
  /** Display name or internal name from the game ("Nunu & Willump", "game_character_displayname_LeeSin"). */
  byName(name: unknown): string | null
}

const normalize = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function createChampionLookup(entries: readonly ChampionIndexEntry[]): ChampionLookup {
  const keys = new Map<number, string>()
  const names = new Map<string, string>()
  for (const { id, key, name } of entries) {
    keys.set(key, id)
    names.set(normalize(name), id)
    names.set(normalize(id), id)
  }
  return {
    byKey: (key) => (typeof key === 'number' ? (keys.get(key) ?? null) : null),
    byName: (name) => {
      if (typeof name !== 'string' || !name) return null
      const direct = names.get(normalize(name))
      if (direct) return direct
      // Internal names look like "game_character_displayname_Chogath" or "Character_Seraphine_Name".
      const raw = /^(?:game_character_displayname_|character_)(.+?)(?:_name)?$/i.exec(name)?.[1]
      return raw ? (names.get(normalize(raw)) ?? null) : null
    }
  }
}

/** What the League client's gameflow phase means for the overlay. */
export type ClientPhase = 'none' | 'lobby' | 'champSelect' | 'game' | 'postGame'

export function mapGameflowPhase(phase: unknown): ClientPhase {
  switch (phase) {
    // In a lobby, in queue, or accepting a match: no teams yet.
    case 'Lobby':
    case 'Matchmaking':
    case 'ReadyCheck':
      return 'lobby'
    case 'ChampSelect':
      return 'champSelect'
    // Loading screen vs. in game is decided by the Live Client Data API (see detector.ts).
    case 'GameStart':
    case 'InProgress':
    case 'Reconnect':
      return 'game'
    case 'WaitingForStats':
    case 'PreEndOfGame':
    case 'EndOfGame':
      return 'postGame'
    default:
      return 'none'
  }
}

/**
 * Modes the overlay stays out of: TFT and Swarm have no 5v5 teams, Arena has many small teams,
 * and Riot's policy rules out Brawl data.
 */
const UNSUPPORTED_MODES = new Set(['TFT', 'CHERRY', 'STRAWBERRY', 'BRAWL'])

export function isSupportedGameMode(mode: unknown): boolean {
  return typeof mode !== 'string' || !UNSUPPORTED_MODES.has(mode.toUpperCase())
}

const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((v): v is Record<string, unknown> => typeof v === 'object' && v !== null) : []

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}

/**
 * Champ select: `GET /lol-champ-select/v1/session`.
 * Your team shows picks and hovers (the client shows you both). The enemy team only shows locked
 * picks, because the client hides enemy hovers. In blind pick (`hasSimultaneousPicks`) the client
 * hides enemy picks until loading, so none are shown, even if the session were to contain them.
 */
export function rosterFromChampSelect(session: unknown, lookup: ChampionLookup): Roster {
  const s = record(session)
  const localCell = s['localPlayerCellId']
  const byCell = (a: Record<string, unknown>, b: Record<string, unknown>): number =>
    Number(a['cellId']) - Number(b['cellId'])
  const myTeam = records(s['myTeam']).sort(byCell)
  const theirTeam = records(s['theirTeam']).sort(byCell)
  const pickOrHover = (p: Record<string, unknown>): string | null =>
    lookup.byKey(p['championId']) ?? lookup.byKey(p['championPickIntent'])

  const me = myTeam.find((p) => p['cellId'] === localCell)
  const enemyPicksHidden = s['hasSimultaneousPicks'] === true
  return {
    self: me ? pickOrHover(me) : null,
    allies: myTeam.filter((p) => p !== me).map(pickOrHover),
    enemies: theirTeam.map((p) => (enemyPicksHidden ? null : lookup.byKey(p['championId'])))
  }
}

/**
 * Loading screen: `GET /lol-gameflow/v1/session`. Both teams are known by now.
 * `myPuuid` (from `/lol-summoner/v1/current-summoner`) only finds which entry is you.
 */
export function rosterFromGameflowSession(session: unknown, myPuuid: string | null, lookup: ChampionLookup): Roster | null {
  const gameData = record(record(session)['gameData'])
  const teamOne = records(gameData['teamOne'])
  const teamTwo = records(gameData['teamTwo'])
  if (!teamOne.length && !teamTwo.length) return null

  const isMe = (p: Record<string, unknown>): boolean => myPuuid !== null && p['puuid'] === myPuuid
  const mine = teamTwo.some(isMe) ? teamTwo : teamOne
  const theirs = mine === teamOne ? teamTwo : teamOne
  const me = mine.find(isMe)
  const champ = (p: Record<string, unknown>): string | null => lookup.byKey(p['championId'])

  return {
    self: me ? champ(me) : null,
    allies: mine.filter((p) => p !== me).map(champ),
    enemies: theirs.map(champ)
  }
}

/**
 * In game: `GET /liveclientdata/playerlist` + `/liveclientdata/activeplayername`.
 * Only `championName`, `rawChampionName`, `team`, and `riotId` are read (to know which champions
 * are on each team and which one is you). Never items, levels, scores, or anything else.
 */
export function rosterFromLivePlayers(players: unknown, activeRiotId: unknown, lookup: ChampionLookup): Roster | null {
  const list = records(players)
  if (!list.length) return null

  const sameId = (a: unknown, b: unknown): boolean =>
    typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase()
  const me = list.find((p) => sameId(p['riotId'], activeRiotId) || sameId(p['summonerName'], activeRiotId))
  const myTeam = me ? me['team'] : list[0]['team']
  const champ = (p: Record<string, unknown>): string | null =>
    lookup.byName(p['championName']) ?? lookup.byName(p['rawChampionName'])

  return {
    self: me ? champ(me) : null,
    allies: list.filter((p) => p !== me && p['team'] === myTeam).map(champ),
    enemies: list.filter((p) => p['team'] !== myTeam).map(champ)
  }
}

export function sameRoster(a: Roster | null, b: Roster | null): boolean {
  if (a === null || b === null) return a === b
  const same = (x: (string | null)[], y: (string | null)[]): boolean =>
    x.length === y.length && x.every((v, i) => v === y[i])
  return a.self === b.self && same(a.allies, b.allies) && same(a.enemies, b.enemies)
}

// League client credentials (port + password for https://127.0.0.1:<port>)

export interface LcuCredentials {
  port: number
  password: string
}

/**
 * The Riot Client records where League is installed in
 * `Metadata/league_of_legends.live/league_of_legends.live.product_settings.yaml`, as a line like
 * `product_install_full_path: "C:/Riot Games/League of Legends"`. Returns that path.
 */
export function parseInstallPath(yaml: string): string | null {
  const m = /^\s*product_install_full_path:\s*"?([^"\r\n]+?)"?\s*$/m.exec(yaml)
  return m ? m[1] : null
}

/** Lockfile format: `LeagueClient:<pid>:<port>:<password>:https`. */
export function parseLockfile(text: string): LcuCredentials | null {
  const [, , port, password, protocol] = text.trim().split(':')
  const n = Number(port)
  return protocol === 'https' && Number.isInteger(n) && n > 0 && password ? { port: n, password } : null
}

/** From a `LeagueClientUx` command line: `--app-port=<port>` and `--remoting-auth-token=<password>`. */
export function parseClientCommandLine(line: string): LcuCredentials | null {
  const port = Number(/--app-port=["']?(\d+)/.exec(line)?.[1])
  const password = /--remoting-auth-token=["']?([\w-]+)/.exec(line)?.[1]
  return Number.isInteger(port) && port > 0 && password ? { port, password } : null
}

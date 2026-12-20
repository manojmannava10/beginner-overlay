import type { Phase, Roster } from '@shared/types'
import championIndex from '../../../data/champion-index.json'
import { getJson, HttpStatusError, lockfileCredentials, processCredentials, type LcuCredentials } from './localApi'
import {
  createChampionLookup,
  isSupportedGameMode,
  mapGameflowPhase,
  rosterFromChampSelect,
  rosterFromGameflowSession,
  rosterFromLivePlayers,
  sameRoster
} from './parse'

/**
 * Works out the game phase and both teams by polling League's local APIs.
 *
 * - Champ select:   League Client API champ select session (your team's picks and hovers,
 *                   the enemy team's locked picks).
 * - Loading screen: League Client API gameflow session (both teams), while the game's own
 *                   Live Client Data API isn't up yet or the game clock hasn't started.
 * - In game:        the game clock is running. The roster is confirmed once from `playerlist`.
 * - Post game:      the client's end-of-game phases.
 *
 * Everything stays on this computer (127.0.0.1). See COMPLIANCE.md for what may be read.
 */

export type LeagueStatus = 'notRunning' | 'connected'

export interface Detection {
  phase: Phase
  /** null = no new information; keep the current roster. */
  roster: Roster | null
}

export interface DetectorEvents {
  onDetection(detection: Detection): void
  onStatus(status: LeagueStatus): void
  /** Dev logging. Never receives credentials. */
  log?(message: string): void
}

const CONNECTED_POLL_MS = 1000
// Finding the client can mean starting a process (PowerShell on Windows), so retry more slowly.
const SEARCH_POLL_MS = 4000
// Reading the client's command line starts a process (PowerShell on Windows), so it's only a
// fallback for when the lockfile can't be found, and runs at most this often.
const PROCESS_SCAN_MS = 20000
const LCU_TIMEOUT_MS = 2000
const LIVE_PORT = 2999
const LIVE_TIMEOUT_MS = 1000

const lookup = createChampionLookup(championIndex.champions)

interface GameState {
  supported: boolean
  roster: Roster | null
  liveRosterDone: boolean
}

export class LeagueDetector {
  private creds: LcuCredentials | null = null
  private lastProcessScan = 0
  private myPuuid: string | null = null
  private game: GameState | null = null
  private status: LeagueStatus | null = null
  private last: Detection | null = null
  private timer: NodeJS.Timeout | null = null
  private running = false

  constructor(private readonly events: DetectorEvents) {}

  start(): void {
    if (this.running) return
    this.running = true
    void this.loop()
  }

  stop(): void {
    this.running = false
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
  }

  /** The most recent detection (used when switching back from manual phase control). */
  get latest(): Detection {
    return this.last ?? { phase: 'none', roster: null }
  }

  private async loop(): Promise<void> {
    let delay = SEARCH_POLL_MS
    try {
      delay = (await this.tick()) ? CONNECTED_POLL_MS : SEARCH_POLL_MS
    } catch (error) {
      this.events.log?.(`[league] unexpected error: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (this.running) this.timer = setTimeout(() => void this.loop(), delay)
  }

  /** One poll. Returns true while the League client is connected. */
  private async tick(): Promise<boolean> {
    if (!this.creds) this.creds = await this.findClient()
    this.setStatus(this.creds ? 'connected' : 'notRunning')

    if (!this.creds) {
      // No client (closed, or not found). A game can still be running on its own.
      this.emit(await this.gameWithoutClient())
      return false
    }

    try {
      const clientPhase = mapGameflowPhase(await this.lcu('/lol-gameflow/v1/gameflow-phase'))
      if (clientPhase !== 'game') this.game = null
      switch (clientPhase) {
        case 'champSelect':
          this.emit({ phase: 'champSelect', roster: rosterFromChampSelect(await this.lcu('/lol-champ-select/v1/session'), lookup) })
          break
        case 'game':
          this.emit(await this.gamePhase())
          break
        case 'lobby':
          // No teams yet; clear the last game's champions.
          this.emit({ phase: 'lobby', roster: { self: null, allies: [], enemies: [] } })
          break
        default:
          this.emit({ phase: clientPhase, roster: null })
      }
      return true
    } catch (error) {
      if (error instanceof HttpStatusError) {
        // The client answered but that data isn't there right now (e.g. champ select just ended).
        // Keep the current state; the next poll catches up.
        return true
      }
      // Connection failed: the client closed or restarted with a new port and password.
      this.events.log?.('[league] lost the League client connection')
      this.creds = null
      this.myPuuid = null
      this.game = null
      this.setStatus('notRunning')
      this.emit({ phase: 'none', roster: null })
      return false
    }
  }

  /** Tries the lockfile first (cheap), then the running client's command line. */
  private async findClient(): Promise<LcuCredentials | null> {
    const finders = [lockfileCredentials]
    if (Date.now() - this.lastProcessScan >= PROCESS_SCAN_MS) {
      this.lastProcessScan = Date.now()
      finders.push(processCredentials)
    }
    for (const find of finders) {
      const creds = await find()
      if (creds && (await this.responds(creds))) {
        this.events.log?.(`[league] connected to the League client on port ${creds.port}`)
        return creds
      }
    }
    return null
  }

  private async responds(creds: LcuCredentials): Promise<boolean> {
    try {
      await getJson(creds.port, '/lol-gameflow/v1/gameflow-phase', { password: creds.password, timeoutMs: LCU_TIMEOUT_MS })
      return true
    } catch {
      return false // a stale lockfile from a crashed client, or the client is still starting
    }
  }

  private lcu(path: string): Promise<unknown> {
    const creds = this.creds
    if (!creds) return Promise.reject(new Error('not connected'))
    return getJson(creds.port, path, { password: creds.password, timeoutMs: LCU_TIMEOUT_MS })
  }

  private live(path: string): Promise<unknown> {
    return getJson(LIVE_PORT, `/liveclientdata/${path}`, { timeoutMs: LIVE_TIMEOUT_MS })
  }

  /** Loading screen or in game, decided by whether the game clock has started. */
  private async gamePhase(): Promise<Detection> {
    if (!this.game) {
      const session = await this.lcu('/lol-gameflow/v1/session')
      const s = session as { gameData?: { queue?: { gameMode?: unknown } }; map?: { gameMode?: unknown } }
      const mode = s.gameData?.queue?.gameMode ?? s.map?.gameMode
      if (!isSupportedGameMode(mode)) {
        this.events.log?.(`[league] game mode ${String(mode)} isn't supported; the panel stays hidden`)
        this.game = { supported: false, roster: null, liveRosterDone: true }
      } else {
        this.myPuuid ??= await this.currentPuuid()
        this.game = { supported: true, roster: rosterFromGameflowSession(session, this.myPuuid, lookup), liveRosterDone: false }
      }
    }
    const game = this.game
    if (!game.supported) return { phase: 'none', roster: null }

    if (!(await this.gameClockRunning())) return { phase: 'loading', roster: game.roster }

    if (!game.liveRosterDone) {
      const live = await this.liveRoster()
      if (live) {
        game.liveRosterDone = true
        if (live.self !== null || game.roster === null) game.roster = live
      }
    }
    return { phase: 'inGame', roster: game.roster }
  }

  private async currentPuuid(): Promise<string | null> {
    try {
      const me = (await this.lcu('/lol-summoner/v1/current-summoner')) as { puuid?: unknown }
      return typeof me.puuid === 'string' ? me.puuid : null
    } catch {
      return null
    }
  }

  private async gameClockRunning(): Promise<boolean> {
    try {
      const stats = (await this.live('gamestats')) as { gameTime?: unknown; gameMode?: unknown }
      return typeof stats.gameTime === 'number' && stats.gameTime > 0
    } catch {
      return false // the game's API isn't up yet: still loading
    }
  }

  private async liveRoster(): Promise<Roster | null> {
    try {
      const [players, activeName] = await Promise.all([this.live('playerlist'), this.live('activeplayername')])
      return rosterFromLivePlayers(players, activeName, lookup)
    } catch {
      return null
    }
  }

  /** Without the client we can't see champ select or loading, but an in-progress game still shows up. */
  private async gameWithoutClient(): Promise<Detection> {
    try {
      const stats = (await this.live('gamestats')) as { gameTime?: unknown; gameMode?: unknown }
      if (!isSupportedGameMode(stats.gameMode) || typeof stats.gameTime !== 'number' || stats.gameTime <= 0) {
        return { phase: 'none', roster: null }
      }
      const haveRoster = this.last?.phase === 'inGame' && this.last.roster !== null
      return { phase: 'inGame', roster: haveRoster ? null : await this.liveRoster() }
    } catch {
      return { phase: 'none', roster: null }
    }
  }

  private setStatus(status: LeagueStatus): void {
    if (status === this.status) return
    this.status = status
    this.events.onStatus(status)
  }

  private emit(detection: Detection): void {
    const last = this.last
    const rosterChanged = detection.roster !== null && !sameRoster(detection.roster, last?.roster ?? null)
    if (last && last.phase === detection.phase && !rosterChanged) return
    this.last = { phase: detection.phase, roster: detection.roster ?? last?.roster ?? null }
    if (last?.phase !== detection.phase) this.events.log?.(`[league] phase: ${detection.phase}`)
    this.events.onDetection(detection)
  }
}

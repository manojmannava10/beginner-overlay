/** Where the player is in the League flow. Driven by mock/dev input for now. */
export type Phase = 'none' | 'lobby' | 'champSelect' | 'loading' | 'inGame' | 'postGame'

export const PHASES: readonly Phase[] = ['none', 'lobby', 'champSelect', 'loading', 'inGame', 'postGame']

export function isPhase(value: unknown): value is Phase {
  return typeof value === 'string' && (PHASES as readonly string[]).includes(value)
}

/** Static champion info, as stored in /data/champions/<id>.json. */
export interface ChampionInfo {
  /** Data Dragon champion id, e.g. "LeeSin". Also used for the portrait URL. */
  id: string
  /** Display name, e.g. "Lee Sin". */
  name: string
  summary: string
  abilities: { passive: string; q: string; w: string; e: string; r: string }
  /** 2–3 tips for playing against this champion. */
  tipsAgainst: string[]
  /** 1–3 hazards, shown with a ⚠️ icon. */
  watchOutFor: string[]
  /** 1–2 tips for playing alongside this champion, shown with a 🤝 icon. */
  tipsWith: string[]
  /** For when the player is on this champion themselves. */
  howToPlay: {
    /** A simple ability combo in plain words, e.g. "E to charm, then Q, then W". */
    combo: string
    /** 2–3 simple tips. */
    basics: string[]
  }
}

/**
 * The two teams, from the player's point of view. Champion ids, top to bottom.
 * `null` = slot not locked in yet.
 */
export interface Roster {
  /** The player's own champion. Shown first in "Your team", marked "You". */
  self: string | null
  /** The player's 4 teammates. */
  allies: (string | null)[]
  enemies: (string | null)[]
}

/** Which kind of card a portrait opens. Decides the card's sections and accent color. */
export type CardKind = 'enemy' | 'ally' | 'self'

/** A specific portrait. The same champion can be on both teams (e.g. blind pick). */
export interface CardRef {
  kind: CardKind
  championId: string
}

export function isCardRef(value: unknown): value is CardRef {
  if (typeof value !== 'object' || value === null) return false
  const { kind, championId } = value as Record<string, unknown>
  return (kind === 'enemy' || kind === 'ally' || kind === 'self') && typeof championId === 'string'
}

export function sameCard(a: CardRef | null, b: CardRef | null): boolean {
  return a !== null && b !== null && a.kind === b.kind && a.championId === b.championId
}

/** What the renderer needs to draw the panel. Sent from main on every change. */
export interface OverlayState extends Roster {
  phase: Phase
  /** Portrait whose card is open, or null. */
  selected: CardRef | null
  /** In game: panel pinned open with the hotkey (no need to hold Tab). */
  pinned: boolean
}

export const IPC = {
  state: 'overlay:state',
  getState: 'overlay:get-state',
  toggleCard: 'overlay:toggle-card',
  closeCard: 'overlay:close-card',
  openBuilds: 'overlay:open-builds',
  panelDragStart: 'overlay:panel-drag-start',
  panelDragMove: 'overlay:panel-drag-move',
  panelDragEnd: 'overlay:panel-drag-end',
  panelResetPosition: 'overlay:panel-reset-position'
} as const

/** The API the preload exposes on `window.overlay`. */
export interface OverlayApi {
  getState(): Promise<OverlayState>
  /** Subscribe to state pushes. Returns an unsubscribe function. */
  onState(callback: (state: OverlayState) => void): () => void
  /** Open the card for a portrait, or close it if it's already open. */
  toggleCard(card: CardRef): void
  closeCard(): void
  /**
   * Open the player's own champion's build page in the default browser.
   * Main decides the URL and ignores this outside champ select / loading.
   */
  openBuilds(): void
  /** Drag the panel up or down by its grip. `deltaY` is the total move since the drag started. */
  startPanelDrag(): void
  dragPanel(deltaY: number): void
  endPanelDrag(): void
  /** Back to the default position (just above League's largest minimap). */
  resetPanelPosition(): void
}

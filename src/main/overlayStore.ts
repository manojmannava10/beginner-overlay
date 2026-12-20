// Type-only imports keep this file runnable under `node --test` (no path aliases there).
import type { CardRef, OverlayState, Phase, Roster } from '@shared/types'

/**
 * Single source of truth for the overlay. Pure logic, no Electron imports,
 * so the visibility rules are easy to read and test.
 *
 * Visibility rules:
 * - lobby, champSelect, loading: shown automatically; the hotkey (F1) hides/shows it.
 * - inGame: shown only while Tab is held; the hotkey pins it open/closed.
 * - none, postGame: always hidden.
 * Whenever the panel is hidden, the card closes too.
 *
 * The builds link (your own card) only works in champSelect and loading:
 * opening a browser mid-match would pull the player out of the game.
 */
export class OverlayStore {
  private phase: Phase = 'none'
  private roster: Roster = { self: null, allies: [], enemies: [] }
  private selected: CardRef | null = null
  private pinned = false
  private hiddenByUser = false
  private tabHeld = false
  private readonly listeners = new Set<() => void>()

  get visible(): boolean {
    switch (this.phase) {
      case 'lobby':
      case 'champSelect':
      case 'loading':
        return !this.hiddenByUser
      case 'inGame':
        return this.tabHeld || this.pinned
      default:
        return false
    }
  }

  get currentPhase(): Phase {
    return this.phase
  }

  /** The player's champion, if the builds link may be opened right now. */
  get buildsChampionId(): string | null {
    const buildsPhase = this.phase === 'champSelect' || this.phase === 'loading'
    return buildsPhase && this.visible ? this.roster.self : null
  }

  get snapshot(): OverlayState {
    return {
      phase: this.phase,
      self: this.roster.self,
      allies: [...this.roster.allies],
      enemies: [...this.roster.enemies],
      selected: this.selected,
      pinned: this.pinned
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  setPhase(phase: Phase): void {
    if (phase === this.phase) return
    this.phase = phase
    // Each phase starts fresh: auto-shown phases show, in-game starts unpinned.
    this.pinned = false
    this.hiddenByUser = false
    this.selected = null
    this.commit()
  }

  setRoster(roster: Roster): void {
    this.roster = { self: roster.self, allies: [...roster.allies], enemies: [...roster.enemies] }
    if (this.selected && !this.isOnRoster(this.selected)) this.selected = null
    this.commit()
  }

  setTabHeld(held: boolean): void {
    if (held === this.tabHeld) return
    this.tabHeld = held
    // Tab only matters in game. Track it anyway so entering inGame with Tab down works.
    if (this.phase === 'inGame') this.commit()
  }

  /** F1: hide/show in champ select and loading, pin/unpin in game. */
  pressHotkey(): void {
    if (this.phase === 'lobby' || this.phase === 'champSelect' || this.phase === 'loading') {
      this.hiddenByUser = !this.hiddenByUser
    } else if (this.phase === 'inGame') {
      this.pinned = !this.pinned
    } else {
      return
    }
    this.commit()
  }

  toggleCard(card: CardRef): void {
    if (!this.visible || !this.isOnRoster(card)) return
    const same = this.selected?.kind === card.kind && this.selected.championId === card.championId
    this.selected = same ? null : { kind: card.kind, championId: card.championId }
    this.commit()
  }

  closeCard(): void {
    if (this.selected === null) return
    this.selected = null
    this.commit()
  }

  private isOnRoster({ kind, championId }: CardRef): boolean {
    switch (kind) {
      case 'self':
        return this.roster.self === championId
      case 'ally':
        return this.roster.allies.includes(championId)
      case 'enemy':
        return this.roster.enemies.includes(championId)
    }
  }

  private commit(): void {
    if (!this.visible) this.selected = null
    for (const listener of this.listeners) listener()
  }
}

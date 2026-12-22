import type { CardKind, Phase } from '@shared/types'

export type CardSection =
  | 'summary'
  | 'abilities'
  | 'tipsAgainst'
  | 'watchOutFor'
  | 'tipsWith'
  | 'howToPlay'
  | 'buildsLink'

/** Phases where the panel can be shown at all. */
type PanelPhase = 'champSelect' | 'loading' | 'inGame'

/** What each card type shows in each phase, in order. */
const CARD_SECTIONS: Record<CardKind, Record<PanelPhase, CardSection[]>> = {
  enemy: {
    champSelect: ['summary', 'abilities', 'tipsAgainst'],
    loading: ['abilities', 'summary', 'watchOutFor'],
    inGame: ['abilities', 'tipsAgainst', 'watchOutFor']
  },
  ally: {
    champSelect: ['summary', 'abilities', 'tipsWith'],
    loading: ['summary', 'abilities', 'tipsWith'],
    inGame: ['summary', 'abilities', 'tipsWith']
  },
  self: {
    champSelect: ['abilities', 'howToPlay', 'buildsLink'],
    loading: ['abilities', 'howToPlay', 'buildsLink'],
    // No builds link in game: opening a browser mid-match pulls the player out of the game.
    inGame: ['abilities', 'howToPlay']
  }
}

/** Sections for a card, or undefined if no card should show in this phase. */
export function cardSections(kind: CardKind, phase: Phase): CardSection[] | undefined {
  if (phase === 'champSelect' || phase === 'loading' || phase === 'inGame') {
    return CARD_SECTIONS[kind][phase]
  }
  return undefined
}

export const PHASE_LABELS: Record<Phase, string> = {
  none: '',
  lobby: 'Lobby',
  champSelect: 'Champ select',
  loading: 'Loading',
  inGame: 'In game',
  postGame: ''
}

export const KIND_LABELS: Record<CardKind, string> = {
  enemy: 'Enemy',
  ally: 'Ally',
  self: 'You'
}

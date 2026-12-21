import { RIOT_DISCLAIMER } from '@shared/constants'
import { sameCard, type CardRef, type OverlayState } from '@shared/types'
import { championName } from '../lib/champions'
import { PHASE_LABELS } from '../lib/cardSections'
import { usePanelDrag } from '../lib/usePanelDrag'
import { Portrait } from './Portrait'

export type PanelTab = 'enemies' | 'team'

interface Props {
  state: OverlayState
  tab: PanelTab
  onTabChange(tab: PanelTab): void
  /** A card is open beside the panel. */
  joined: boolean
  ddragonVersion: string | null | undefined
  onPortraitClick(card: CardRef): void
}

/**
 * The side panel. Two tabs ("Enemies" | "Your team") instead of stacking both teams:
 * ten stacked portraits would be ~850px tall, which would cover the in-game minimap
 * on a 1080p screen and not fit at all at 125% display scaling.
 */
export function Panel({ state, tab, onTabChange, joined, ddragonVersion, onPortraitClick }: Props): React.JSX.Element {
  const drag = usePanelDrag()
  // Lobby / queue / ready check: no teams yet, so the panel just shows it's ready.
  const waiting = state.phase === 'lobby'
  const hint = state.phase === 'inGame' ? (state.pinned ? '📌 F1 unpin' : 'F1 to pin') : 'F1 to hide'

  const slots: { kind: CardRef['kind']; championId: string | null }[] =
    tab === 'enemies'
      ? state.enemies.map((championId) => ({ kind: 'enemy', championId }))
      : [
          { kind: 'self', championId: state.self },
          ...state.allies.map((championId) => ({
            kind: 'ally' as const,
            championId
          }))
        ]

  return (
    <nav className={`panel framed${joined ? ' panel--joined' : ''}`} aria-label="Teams">
      <header className="panel__header">
        <div className="panel__grip" title="Drag to move up or down · double-click to reset" {...drag}>
          <span aria-hidden />
        </div>
        {!waiting && (
          <div className="tabs" role="tablist">
            <TabButton tab="enemies" label="Enemies" current={tab} onSelect={onTabChange} />
            <TabButton tab="team" label="Your team" current={tab} onSelect={onTabChange} />
          </div>
        )}
        <span className="panel__phase">{PHASE_LABELS[state.phase]}</span>
      </header>
      <div className="rule" aria-hidden />

      {waiting ? (
        <div className="panel__waiting" role="status">
          <span className="panel__waiting-mark" aria-hidden />
          <p className="panel__waiting-title">Waiting for champ select</p>
          <p className="panel__waiting-text">Both teams show up here once picks start.</p>
          {/* Riot's required notice, readily visible before any card is opened (cards repeat it). */}
          <p className="panel__legal">{RIOT_DISCLAIMER}</p>
        </div>
      ) : (
        <ul className="panel__list" role="tabpanel" aria-label={tab === 'enemies' ? 'Enemies' : 'Your team'}>
          {slots.map(({ kind, championId }, slot) => {
            const isSelf = kind === 'self'
            if (championId === null) {
              return (
                <li key={`empty-${slot}`} className={`slot slot--empty${isSelf ? ' slot--self' : ''}`}>
                  <span className="portrait portrait--placeholder">?</span>
                  <span className="slot__name">{isSelf ? 'You' : 'Picking…'}</span>
                </li>
              )
            }
            const card: CardRef = { kind, championId }
            const selected = sameCard(state.selected, card)
            return (
              <li key={`${kind}-${championId}`}>
                <button
                  type="button"
                  className={`slot slot--${kind}${selected ? ' slot--selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => onPortraitClick(card)}
                >
                  <span className="slot__portrait">
                    <Portrait
                      championId={championId}
                      name={championName(championId)}
                      ddragonVersion={ddragonVersion}
                      size={44}
                    />
                    {isSelf && <span className="you-badge">You</span>}
                  </span>
                  <span className="slot__name">{championName(championId)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="rule" aria-hidden />
      <footer className="panel__hint">{hint}</footer>
    </nav>
  )
}

function TabButton({
  tab,
  label,
  current,
  onSelect
}: {
  tab: PanelTab
  label: string
  current: PanelTab
  onSelect(tab: PanelTab): void
}): React.JSX.Element {
  const active = tab === current
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`tab tab--${tab}${active ? ' tab--active' : ''}`}
      onClick={() => onSelect(tab)}
    >
      {label}
    </button>
  )
}

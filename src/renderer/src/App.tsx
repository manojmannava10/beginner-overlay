import { useEffect, useState } from 'react'
import type { OverlayState } from '@shared/types'
import { ChampionCard } from './components/ChampionCard'
import { Panel, type PanelTab } from './components/Panel'
import { getChampion } from './lib/champions'
import { cardSections } from './lib/cardSections'
import { useDataDragonVersion } from './lib/dataDragon'

export function App(): React.JSX.Element | null {
  const [state, setState] = useState<OverlayState | null>(null)
  const [tab, setTab] = useState<PanelTab>('enemies')
  const ddragonVersion = useDataDragonVersion()

  useEffect(() => {
    let gotPush = false
    const unsubscribe = window.overlay.onState((next) => {
      gotPush = true
      setState(next)
    })
    // Initial state, unless a push already arrived (pushes are always newer).
    void window.overlay.getState().then((initial) => {
      if (!gotPush) setState(initial)
    })
    return unsubscribe
  }, [])

  // Each new phase opens on the enemy team, the panel's main job.
  const phase = state?.phase
  useEffect(() => setTab('enemies'), [phase])

  if (!state) return null

  const selected = state.selected
  const sections = selected ? cardSections(selected.kind, state.phase) : undefined
  const cardOpen = selected !== null && sections !== undefined

  return (
    <div className="overlay">
      {cardOpen && (
        <ChampionCard
          key={`${selected.kind}-${selected.championId}`}
          kind={selected.kind}
          championId={selected.championId}
          champion={getChampion(selected.championId)}
          sections={sections}
          ddragonVersion={ddragonVersion}
          onClose={() => window.overlay.closeCard()}
          onOpenBuilds={() => window.overlay.openBuilds()}
        />
      )}
      <Panel
        state={state}
        tab={tab}
        onTabChange={setTab}
        joined={cardOpen}
        ddragonVersion={ddragonVersion}
        onPortraitClick={(card) => window.overlay.toggleCard(card)}
      />
    </div>
  )
}

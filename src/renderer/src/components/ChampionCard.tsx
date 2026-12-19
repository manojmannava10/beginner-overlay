import { RIOT_DISCLAIMER } from '@shared/constants'
import type { CardKind, ChampionInfo } from '@shared/types'
import { KIND_LABELS, type CardSection } from '../lib/cardSections'
import { Portrait } from './Portrait'

interface Props {
  kind: CardKind
  championId: string
  champion: ChampionInfo | undefined
  sections: CardSection[]
  ddragonVersion: string | null | undefined
  onClose(): void
  onOpenBuilds(): void
}

const ABILITY_KEYS = [
  ['passive', 'P'],
  ['q', 'Q'],
  ['w', 'W'],
  ['e', 'E'],
  ['r', 'R']
] as const

/** One card for every portrait. `kind` sets the accent color; `sections` decide the content. */
export function ChampionCard({
  kind,
  championId,
  champion,
  sections,
  ddragonVersion,
  onClose,
  onOpenBuilds
}: Props): React.JSX.Element {
  const name = champion?.name ?? championId

  return (
    <article className={`card card--${kind}`} aria-label={`${name} info`}>
      <header className="card__header">
        <Portrait championId={championId} name={name} ddragonVersion={ddragonVersion} size={36} />
        <div className="card__title">
          <span className="card__kind">{KIND_LABELS[kind]}</span>
          <h1 className="card__name">{name}</h1>
        </div>
        <button type="button" className="card__close" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className="card__body">
        {champion ? (
          sections.map((section) => (
            <Section key={section} section={section} champion={champion} onOpenBuilds={onOpenBuilds} />
          ))
        ) : (
          <p className="muted">No info for this champion yet.</p>
        )}
      </div>

      <footer className="disclaimer">{RIOT_DISCLAIMER}</footer>
    </article>
  )
}

function Section({
  section,
  champion,
  onOpenBuilds
}: {
  section: CardSection
  champion: ChampionInfo
  onOpenBuilds(): void
}): React.JSX.Element {
  switch (section) {
    case 'summary':
      return (
        <section>
          <h2>What they do</h2>
          <p>{champion.summary}</p>
        </section>
      )
    case 'abilities':
      return (
        <section>
          <h2>Abilities</h2>
          <ul className="abilities">
            {ABILITY_KEYS.map(([key, label]) => (
              <li key={key}>
                <span className="key" aria-label={key === 'passive' ? 'Passive' : label}>
                  {label}
                </span>
                <span>{champion.abilities[key]}</span>
              </li>
            ))}
          </ul>
        </section>
      )
    case 'tipsAgainst':
      return (
        <section>
          <h2>Tips against them</h2>
          <ul className="tips">
            {champion.tipsAgainst.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      )
    case 'watchOutFor':
      return (
        <section>
          <h2>Watch out for</h2>
          <IconList className="hazards" icon="⚠️" iconLabel="Warning" items={champion.watchOutFor} />
        </section>
      )
    case 'tipsWith':
      return (
        <section>
          <h2>Playing with them</h2>
          <IconList className="teamwork" icon="🤝" iconLabel="Teamwork" items={champion.tipsWith} />
        </section>
      )
    case 'howToPlay':
      return (
        <section>
          <h2>How to play</h2>
          <p className="combo">
            <span className="combo__label">Combo</span>
            {champion.howToPlay.combo}
          </p>
          <ul className="tips">
            {champion.howToPlay.basics.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      )
    case 'buildsLink':
      // Only a link. We never fetch or show u.gg data in the app (COMPLIANCE.md).
      return (
        <section className="builds">
          <button type="button" className="builds__button" onClick={onOpenBuilds}>
            Open builds on u.gg ↗
          </button>
          <p className="builds__note">Opens u.gg in your browser</p>
        </section>
      )
  }
}

function IconList({
  className,
  icon,
  iconLabel,
  items
}: {
  className: string
  icon: string
  iconLabel: string
  items: string[]
}): React.JSX.Element {
  return (
    <ul className={`icon-list ${className}`}>
      {items.map((item) => (
        <li key={item}>
          <span className="icon-list__icon" role="img" aria-label={iconLabel}>
            {icon}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

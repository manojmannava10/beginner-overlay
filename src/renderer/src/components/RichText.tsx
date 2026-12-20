import { createContext, useContext, useMemo } from 'react'
import { EFFECTS, parseRichText, type EffectKey } from '@shared/effects'

/** Reports hovering an effect term (element) or leaving it (null). Provided by the card. */
export const EffectHoverContext = createContext<(effect: EffectKey | null, anchor: HTMLElement | null) => void>(() => {})

/** Card text with [[effect|text]] markup: effects are underlined, colored, and explained on hover. */
export function RichText({ text }: { text: string }): React.JSX.Element {
  const onHover = useContext(EffectHoverContext)
  const parts = useMemo(() => parseRichText(text), [text])
  return (
    <>
      {parts.map((part, i) =>
        part.effect ? (
          <span
            key={i}
            className={`fx fx--${EFFECTS[part.effect].category}`}
            onMouseEnter={(e) => onHover(part.effect!, e.currentTarget)}
            onMouseLeave={() => onHover(null, null)}
          >
            {part.text}
          </span>
        ) : (
          part.text
        )
      )}
    </>
  )
}

export interface EffectTip {
  effect: EffectKey
  top: number
  left: number
  above: boolean
}

const TIP_WIDTH = 210
const TIP_GAP = 6
const TIP_EDGE = 8

/** Where to put the explanation box, inside the card: below the term, or above it near the bottom. */
export function placeTip(effect: EffectKey, anchor: HTMLElement, container: HTMLElement): EffectTip {
  const a = anchor.getBoundingClientRect()
  const c = container.getBoundingClientRect()
  const center = a.left + a.width / 2 - c.left
  const left = Math.max(TIP_EDGE, Math.min(center - TIP_WIDTH / 2, c.width - TIP_WIDTH - TIP_EDGE))
  const above = a.bottom - c.top > c.height * 0.62
  const top = above ? a.top - c.top - TIP_GAP : a.bottom - c.top + TIP_GAP
  return { effect, top, left, above }
}

export function EffectTooltip({ tip }: { tip: EffectTip }): React.JSX.Element {
  const info = EFFECTS[tip.effect]
  return (
    <div
      className={`fx-tip${tip.above ? ' fx-tip--above' : ''}`}
      role="tooltip"
      style={{ top: tip.top, left: tip.left, width: TIP_WIDTH }}
    >
      <span className={`fx-tip__name fx--${info.category}`}>{info.name}</span>
      <span className="fx-tip__text">{info.summary}</span>
    </div>
  )
}

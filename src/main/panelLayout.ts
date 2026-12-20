/**
 * Where the panel window goes. Pure math (no Electron), so it's easy to test.
 *
 * - Docked to the right edge of the display. The card opens toward the center, but never past
 *   `cardMaxReach` of the screen width, so it never covers the middle.
 * - Vertically, by default, the panel ends just above League's largest minimap.
 * - The player can drag it up or down; that position is stored as `topRatio`
 *   (fraction of the work area height) so it survives resolution changes.
 */

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** The display the panel sits on (Electron's Display has both). */
export interface DisplayArea {
  /** The whole screen. A borderless game covers all of it. */
  bounds: Rect
  /** The screen minus the taskbar / menu bar. The panel always stays inside this. */
  workArea: Rect
}

export interface PanelLayout {
  panelWidth: number
  cardWidth: number
  height: number
  edgeMargin: number
  cardMaxReach: number
  minimapMaxTop: number
  minimapGap: number
}

export interface PanelPlacement {
  cardOpen: boolean
  /** Dragged position, or null for the default (just above the largest minimap). */
  topRatio: number | null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function panelHeight(display: DisplayArea, layout: PanelLayout): number {
  return Math.min(layout.height, display.workArea.height - 2 * layout.edgeMargin)
}

/** The range the panel's top edge may be in: fully inside the work area. */
function topRange(display: DisplayArea, layout: PanelLayout): { min: number; max: number } {
  const area = display.workArea
  const min = area.y + layout.edgeMargin
  const max = area.y + area.height - panelHeight(display, layout) - layout.edgeMargin
  return { min, max: Math.max(min, max) }
}

export function panelBounds(display: DisplayArea, layout: PanelLayout, placement: PanelPlacement): Rect {
  const area = display.workArea
  const height = panelHeight(display, layout)
  const right = area.x + area.width - layout.edgeMargin

  let width = layout.panelWidth
  if (placement.cardOpen) {
    const leftLimit = area.x + Math.round(area.width * layout.cardMaxReach)
    const room = right - layout.panelWidth - leftLimit
    width += Math.max(0, Math.min(layout.cardWidth, room))
  }

  const preferredTop =
    placement.topRatio === null
      ? // Bottom edge just above where the largest minimap starts.
        display.bounds.y +
        Math.round(display.bounds.height * layout.minimapMaxTop) -
        layout.minimapGap -
        height
      : area.y + Math.round(placement.topRatio * area.height)
  const { min, max } = topRange(display, layout)

  return { x: right - width, y: clamp(preferredTop, min, max), width, height }
}

/** Converts a dragged top edge (screen y) into the stored `topRatio`, clamped to the screen. */
export function topRatioForY(display: DisplayArea, layout: PanelLayout, y: number): number {
  const { min, max } = topRange(display, layout)
  const area = display.workArea
  return (clamp(Math.round(y), min, max) - area.y) / area.height
}

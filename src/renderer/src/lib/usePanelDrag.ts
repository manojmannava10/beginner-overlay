import { useRef } from 'react'

/**
 * Pointer handlers for the panel's drag grip. Main moves the window; we only report how far
 * the pointer has moved (in screen coordinates, so the window moving under the pointer
 * doesn't feed back into the drag).
 */
export function usePanelDrag(): {
  onPointerDown(e: React.PointerEvent<HTMLElement>): void
  onPointerMove(e: React.PointerEvent<HTMLElement>): void
  onPointerUp(e: React.PointerEvent<HTMLElement>): void
  onPointerCancel(e: React.PointerEvent<HTMLElement>): void
  onDoubleClick(): void
} {
  const startY = useRef<number | null>(null)
  const frame = useRef<number | null>(null)
  const latest = useRef(0)

  const end = (e: React.PointerEvent<HTMLElement>): void => {
    if (startY.current === null) return
    startY.current = null
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    window.overlay.dragPanel(latest.current)
    window.overlay.endPanelDrag()
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  return {
    onPointerDown(e) {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      startY.current = e.screenY
      latest.current = 0
      window.overlay.startPanelDrag()
    },
    onPointerMove(e) {
      if (startY.current === null) return
      latest.current = Math.round(e.screenY - startY.current)
      // At most one window move per frame.
      frame.current ??= requestAnimationFrame(() => {
        frame.current = null
        window.overlay.dragPanel(latest.current)
      })
    },
    onPointerUp: end,
    onPointerCancel: end,
    onDoubleClick() {
      window.overlay.resetPanelPosition()
    }
  }
}

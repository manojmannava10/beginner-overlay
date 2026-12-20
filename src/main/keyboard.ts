import { uIOhook, UiohookKey, type UiohookKeyboardEvent } from 'uiohook-napi'

/**
 * Global keyboard listener.
 *
 * COMPLIANCE: this only READS key state. It must never send, simulate, or block input.
 * Do not use uIOhook.keyTap / keyToggle anywhere in this project.
 */
export interface KeyboardHandlers {
  onTab(held: boolean): void
  /** F1 pressed (not auto-repeat). */
  onHotkey(): void
  /** Dev only: Ctrl+Shift+1…5 → index 0…4. Omit to disable. */
  onDevPhase?(index: number): void
}

const DEV_PHASE_KEYS: number[] = [
  UiohookKey[1],
  UiohookKey[2],
  UiohookKey[3],
  UiohookKey[4],
  UiohookKey[5]
]

let started = false

/** Starts listening. Returns false if the hook couldn't start (e.g. missing macOS permission). */
export function startKeyboardListener(handlers: KeyboardHandlers): boolean {
  // Keys currently down, so OS auto-repeat doesn't re-trigger toggles.
  const down = new Set<number>()

  uIOhook.on('keydown', (e: UiohookKeyboardEvent) => {
    const isRepeat = down.has(e.keycode)
    down.add(e.keycode)

    if (e.keycode === UiohookKey.Tab) {
      // Alt+Tab (Windows) and Cmd+Tab (macOS) switch apps; that's not the scoreboard.
      if (!e.altKey && !e.metaKey) handlers.onTab(true)
      return
    }
    if (isRepeat) return

    if (e.keycode === UiohookKey.F1) {
      handlers.onHotkey()
    } else if (handlers.onDevPhase && e.ctrlKey && e.shiftKey) {
      const index = DEV_PHASE_KEYS.indexOf(e.keycode)
      if (index >= 0) handlers.onDevPhase(index)
    }
  })

  uIOhook.on('keyup', (e: UiohookKeyboardEvent) => {
    down.delete(e.keycode)
    if (e.keycode === UiohookKey.Tab) handlers.onTab(false)
  })

  try {
    uIOhook.start()
    started = true
    return true
  } catch (error) {
    console.error('[keyboard] Could not start the global keyboard listener:', error)
    return false
  }
}

export function stopKeyboardListener(): void {
  if (!started) return
  started = false
  try {
    uIOhook.stop()
  } catch (error) {
    console.error('[keyboard] Failed to stop listener:', error)
  }
}

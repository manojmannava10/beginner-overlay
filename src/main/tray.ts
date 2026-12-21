import { app, Menu, nativeImage, shell, Tray, type MenuItemConstructorOptions } from 'electron'
import { APP_NAME } from '@shared/constants'
import { PHASES, type Phase } from '@shared/types'
import type { LeagueStatus } from './league/detector'
import type { OverlayStore } from './overlayStore'

const PHASE_LABELS: Record<Phase, string> = {
  none: 'None (no game)',
  lobby: 'Lobby / queue',
  champSelect: 'Champion select',
  loading: 'Loading screen',
  inGame: 'In game',
  postGame: 'Post game'
}

const STATUS_LABELS: Record<LeagueStatus, string> = {
  notRunning: 'League: not running',
  connected: 'League: connected'
}

/** A 16×16 teal dot, drawn in code so we don't need an icon file yet. */
function trayIcon(): Electron.NativeImage {
  const size = 16
  const pixels = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = (x - 7.5) ** 2 + (y - 7.5) ** 2 <= 7 ** 2
      const i = (y * size + x) * 4
      // BGRA
      pixels[i] = 0xc8
      pixels[i + 1] = 0xb4
      pixels[i + 2] = 0x2d
      pixels[i + 3] = inside ? 0xff : 0x00
    }
  }
  return nativeImage.createFromBitmap(pixels, { width: size, height: size })
}

export interface TrayOptions {
  isDev: boolean
  isTesterBuild: boolean
  keyboardOk: boolean
  /** Ctrl+Shift+1…6 also set phases (shown next to each phase). */
  phaseKeys: boolean
  leagueStatus(): LeagueStatus
  /** Phase controls only: true while phases come from League, false while set by hand. */
  isAutoDetect(): boolean
  /** Turns detection from League on (true) or off into test mode with mock teams (false). */
  setAutoDetect(on: boolean): void
  setManualPhase(phase: Phase): void
  onResetPosition(): void
}

/**
 * Tray menu. The panel has no frame or taskbar entry, so this is how you quit.
 * In dev and in the tester build it also holds the manual phase switcher.
 * Returns a function that rebuilds the menu (call it when something it shows changes).
 */
export function createTray(store: OverlayStore, options: TrayOptions): () => void {
  // Testers see "Test: …" and the version (so bug reports say which build they ran).
  const prefix = options.isDev ? 'Dev' : 'Test'
  const title = options.isTesterBuild ? `${APP_NAME} ${app.getVersion()} (test build)` : APP_NAME

  const tray = new Tray(trayIcon())
  tray.setToolTip(APP_NAME)

  const build = (): void => {
    const phaseControls = options.isDev || options.isTesterBuild
    const auto = !phaseControls || options.isAutoDetect()
    const items: MenuItemConstructorOptions[] = [
      { label: title, enabled: false },
      { label: STATUS_LABELS[options.leagueStatus()], enabled: false },
      { label: `Phase: ${PHASE_LABELS[store.currentPhase]}${auto ? '' : ' (set by hand)'}`, enabled: false }
    ]
    if (!options.keyboardOk) {
      if (process.platform === 'darwin' && !options.isDev) {
        // macOS asks for permission the first time; the listener only starts after a relaunch.
        items.push(
          { label: '⚠ Tab and F1 need permission', enabled: false },
          {
            label: 'Open Privacy & Security settings…',
            click: () =>
              void shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility')
          },
          { label: `Then quit and reopen ${APP_NAME}`, enabled: false }
        )
      } else {
        const hint = options.isDev ? 'see console' : "Tab and F1 won't work"
        items.push({ label: `⚠ Keyboard listener failed (${hint})`, enabled: false })
      }
    }
    if (phaseControls) {
      items.push(
        { type: 'separator' },
        {
          label: `${prefix}: detect phase from League`,
          type: 'checkbox',
          checked: auto,
          // A switch: click to turn detection off (test mode) or back on.
          click: () => options.setAutoDetect(!auto)
        },
        {
          label: `${prefix}: set phase by hand (mock teams)`,
          submenu: PHASES.map((phase, i) => ({
            label: options.phaseKeys ? `${PHASE_LABELS[phase]}    Ctrl+Shift+${i + 1}` : PHASE_LABELS[phase],
            type: 'radio' as const,
            checked: !auto && store.currentPhase === phase,
            click: () => options.setManualPhase(phase)
          }))
        },
        { label: `${prefix}: press hotkey (same as F1)`, click: () => store.pressHotkey() }
      )
    }
    items.push(
      { type: 'separator' },
      { label: 'Reset panel position', click: () => options.onResetPosition() },
      { label: `Quit ${APP_NAME}`, click: () => app.quit() }
    )
    tray.setContextMenu(Menu.buildFromTemplate(items))
  }

  build()
  store.subscribe(build)
  return build
}

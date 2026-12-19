import { app, Menu, nativeImage, Tray, type MenuItemConstructorOptions } from 'electron'
import { APP_NAME } from '@shared/constants'
import { PHASES, type Phase } from '@shared/types'
import type { OverlayStore } from './overlayStore'

const PHASE_LABELS: Record<Phase, string> = {
  none: 'None (no game)',
  champSelect: 'Champion select',
  loading: 'Loading screen',
  inGame: 'In game',
  postGame: 'Post game'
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

/**
 * Tray menu. The panel has no frame or taskbar entry, so this is how you quit.
 * In dev it also holds the phase switcher (same as Ctrl+Shift+1…5).
 */
export function createTray(
  store: OverlayStore,
  options: { isDev: boolean; keyboardOk: boolean }
): Tray {
  const tray = new Tray(trayIcon())
  tray.setToolTip(APP_NAME)

  const build = (): void => {
    const items: MenuItemConstructorOptions[] = [
      { label: APP_NAME, enabled: false },
      { label: `Phase: ${PHASE_LABELS[store.currentPhase]}`, enabled: false }
    ]
    if (!options.keyboardOk) {
      items.push({ label: '⚠ Keyboard listener failed (see console)', enabled: false })
    }
    if (options.isDev) {
      items.push(
        { type: 'separator' },
        {
          label: 'Dev: switch phase',
          submenu: PHASES.map((phase, i) => ({
            label: `${PHASE_LABELS[phase]}    Ctrl+Shift+${i + 1}`,
            type: 'radio' as const,
            checked: store.currentPhase === phase,
            click: () => store.setPhase(phase)
          }))
        },
        { label: 'Dev: press hotkey (same as F1)', click: () => store.pressHotkey() }
      )
    }
    items.push({ type: 'separator' }, { label: `Quit ${APP_NAME}`, click: () => app.quit() })
    tray.setContextMenu(Menu.buildFromTemplate(items))
  }

  build()
  store.subscribe(build)
  return tray
}

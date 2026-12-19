import { join } from 'node:path'
import { BrowserWindow, screen, type Rectangle } from 'electron'
import { APP_NAME, LAYOUT } from '@shared/constants'
import { IPC } from '@shared/types'
import type { OverlayStore } from './overlayStore'

/**
 * Window bounds for the panel, docked to the right edge of the primary display.
 *
 * The window is exactly as big as what it draws: just the panel when no card is
 * open, panel + card when one is. So the transparent window never catches clicks
 * meant for the game; only the panel/card area does.
 *
 * TODO: dock to the League client / game window instead of the primary display.
 */
export function computePanelBounds(cardOpen: boolean): Rectangle {
  const area = screen.getPrimaryDisplay().workArea
  const right = area.x + area.width - LAYOUT.edgeMargin
  const height = Math.min(LAYOUT.height, area.height - 2 * LAYOUT.edgeMargin)
  const y = area.y + Math.round((area.height - height) / 2)

  let width: number = LAYOUT.panelWidth
  if (cardOpen) {
    // The card opens toward the center, but never past `cardMaxReach` of the screen.
    const leftLimit = area.x + Math.round(area.width * LAYOUT.cardMaxReach)
    const room = right - LAYOUT.panelWidth - leftLimit
    width += Math.max(0, Math.min(LAYOUT.cardWidth, room))
  }
  return { x: right - width, y, width, height }
}

export function createPanelWindow(isDev: boolean): BrowserWindow {
  const win = new BrowserWindow({
    ...computePanelBounds(false),
    title: APP_NAME,
    show: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    // Never take focus from the game. Clicking the panel must not steal keyboard input.
    focusable: false,
    // macOS: let the first click on the (never-focused) window register as a click.
    acceptFirstMouse: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev
    }
  })

  win.setAlwaysOnTop(true, 'screen-saver')
  if (process.platform === 'darwin') {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  }

  // The panel never navigates or opens other windows.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (isDev && devUrl) {
    void win.loadURL(devUrl)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

function sameBounds(a: Rectangle, b: Rectangle): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

/** Push the store's state into the window: content, size, and visibility. */
export function syncPanelWindow(win: BrowserWindow, store: OverlayStore): void {
  if (win.isDestroyed()) return
  const state = store.snapshot
  win.webContents.send(IPC.state, state)

  if (!store.visible) {
    if (win.isVisible()) win.hide()
    return
  }

  const target = computePanelBounds(state.selected !== null)
  if (!sameBounds(win.getBounds(), target)) win.setBounds(target)

  if (!win.isVisible()) {
    // Re-assert the level each time: some games/fullscreen switches can knock it down.
    win.setAlwaysOnTop(true, 'screen-saver')
    // showInactive, never show(): show() would focus the window and steal input from the game.
    win.showInactive()
  }
}

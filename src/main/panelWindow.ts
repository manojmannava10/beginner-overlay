import { join } from 'node:path'
import { BrowserWindow, screen, type Rectangle } from 'electron'
import { APP_NAME, LAYOUT } from '@shared/constants'
import { IPC } from '@shared/types'
import type { OverlayStore } from './overlayStore'
import { preventAppActivation } from './macPanel'
import { panelBounds, topRatioForY } from './panelLayout'

/**
 * Window bounds for the panel on the primary display (see panelLayout.ts for the rules).
 *
 * The window is exactly as big as what it draws: just the panel when no card is
 * open, panel + card when one is. So the transparent window never catches clicks
 * meant for the game; only the panel/card area does.
 *
 * TODO: dock to the League client / game window instead of the primary display.
 */
export function computePanelBounds(cardOpen: boolean, topRatio: number | null): Rectangle {
  return panelBounds(screen.getPrimaryDisplay(), LAYOUT, { cardOpen, topRatio })
}

/** The stored position for a dragged panel whose top edge is at screen `y`. */
export function panelTopRatioForY(y: number): number {
  return topRatioForY(screen.getPrimaryDisplay(), LAYOUT, y)
}

export function createPanelWindow(isDev: boolean): BrowserWindow {
  const win = new BrowserWindow({
    ...computePanelBounds(false, null),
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
    // macOS: focusable:false alone isn't enough. Clicking any window activates its app, which
    // pulls the player out of a full-screen/borderless game. A 'panel' window is a
    // non-activating NSPanel: clicks don't activate our app, and it floats over full-screen apps.
    ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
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
    // type: 'panel' alone still lets a click or drag activate our app (and hide the game).
    if (!preventAppActivation(win)) console.warn('[panel] Clicking the panel may take focus from the game.')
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

/** Size and place the window for the current state (cheap; called on every drag move). */
export function placePanelWindow(win: BrowserWindow, store: OverlayStore, topRatio: number | null): void {
  if (win.isDestroyed()) return
  const target = computePanelBounds(store.snapshot.selected !== null, topRatio)
  if (!sameBounds(win.getBounds(), target)) win.setBounds(target)
}

/** Push the store's state into the window: content, size, position, and visibility. */
export function syncPanelWindow(win: BrowserWindow, store: OverlayStore, topRatio: number | null): void {
  if (win.isDestroyed()) return
  win.webContents.send(IPC.state, store.snapshot)

  if (!store.visible) {
    if (win.isVisible()) win.hide()
    return
  }

  placePanelWindow(win, store, topRatio)

  if (!win.isVisible()) {
    // Re-assert the level each time: some games/fullscreen switches can knock it down.
    win.setAlwaysOnTop(true, 'screen-saver')
    // showInactive, never show(): show() would focus the window and steal input from the game.
    win.showInactive()
  }
}

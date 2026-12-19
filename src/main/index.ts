import { app, ipcMain, screen } from 'electron'
import { IPC, isCardRef, isPhase, PHASES } from '@shared/types'
import { openBuilds } from './builds'
import { MOCK_ROSTER } from './mockRoster'
import { OverlayStore } from './overlayStore'
import { createPanelWindow, syncPanelWindow } from './panelWindow'
import { startKeyboardListener, stopKeyboardListener } from './keyboard'
import { createTray } from './tray'

const isDev = !app.isPackaged

// One overlay at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  void app.whenReady().then(start)
}

function start(): void {
  // It's an overlay: no Dock icon on macOS. Quit from the tray.
  if (process.platform === 'darwin') app.dock?.hide()

  const store = new OverlayStore()
  store.setRoster(MOCK_ROSTER)

  const panel = createPanelWindow(isDev)
  const sync = (): void => syncPanelWindow(panel, store)
  store.subscribe(sync)
  screen.on('display-metrics-changed', sync)
  screen.on('display-added', sync)
  screen.on('display-removed', sync)

  ipcMain.handle(IPC.getState, () => store.snapshot)
  ipcMain.on(IPC.toggleCard, (_event, card: unknown) => {
    if (isCardRef(card)) store.toggleCard(card)
  })
  ipcMain.on(IPC.closeCard, () => store.closeCard())
  // The renderer can't pick the URL: main builds it from the player's own champion,
  // and only in champ select / loading (never mid-match).
  ipcMain.on(IPC.openBuilds, () => {
    const championId = store.buildsChampionId
    if (championId) openBuilds(championId)
  })

  const keyboardOk = startKeyboardListener({
    onTab: (held) => store.setTabHeld(held),
    onHotkey: () => store.pressHotkey(),
    onDevPhase: isDev ? (index) => store.setPhase(PHASES[index]) : undefined
  })
  if (!keyboardOk && process.platform === 'darwin') {
    console.error(
      '[keyboard] On macOS, allow your terminal (or Electron) under System Settings → ' +
        'Privacy & Security → Accessibility and Input Monitoring, then restart.'
    )
  }

  createTray(store, { isDev, keyboardOk })

  if (isDev) {
    console.log(
      '[dev] Switch phase with Ctrl+Shift+1…5 (none, champSelect, loading, inGame, postGame) ' +
        'or from the tray menu. F1 = hide/show (champ select, loading) or pin (in game).'
    )
    const startPhase = import.meta.env.MAIN_VITE_DEV_START_PHASE
    if (isPhase(startPhase)) store.setPhase(startPhase)
  }
}

app.on('will-quit', stopKeyboardListener)

// The panel window is never closed by the user; keep running until Quit from the tray.
app.on('window-all-closed', () => {})

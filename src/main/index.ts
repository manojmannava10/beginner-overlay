import { app, ipcMain, screen } from 'electron'
import { IPC, isCardRef, isPhase, PHASES, type Phase } from '@shared/types'
import { openBuilds } from './builds'
import { LeagueDetector, type Detection, type LeagueStatus } from './league/detector'
import { MOCK_ROSTER } from './mockRoster'
import { OverlayStore } from './overlayStore'
import { createPanelWindow, panelTopRatioForY, placePanelWindow, syncPanelWindow } from './panelWindow'
import { loadSettings, saveSettings } from './settings'
import { startKeyboardListener, stopKeyboardListener } from './keyboard'
import { createTray } from './tray'

const isDev = !app.isPackaged
/** Windows tester build (`npm run dist:win`): packaged, but keeps the phase switcher. */
const isTesterBuild = import.meta.env.MAIN_VITE_TESTER_BUILD === 'true'
/**
 * Dev and tester builds can also set the phase by hand (with mock teams) for testing without a
 * game. Everyone else only gets phases detected from League. DevTools stay dev-only.
 */
const phaseControls = isDev || isTesterBuild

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

  const settings = loadSettings()
  const panel = createPanelWindow(isDev)
  const sync = (): void => syncPanelWindow(panel, store, settings.panelTopRatio)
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

  // Dragging the panel up/down by its grip. Only the vertical position changes: the panel
  // stays on the right edge, so the card can never end up over the middle of the screen.
  let dragStartY: number | null = null
  ipcMain.on(IPC.panelDragStart, () => {
    if (store.visible) dragStartY = panel.getBounds().y
  })
  ipcMain.on(IPC.panelDragMove, (_event, deltaY: unknown) => {
    if (dragStartY === null || typeof deltaY !== 'number' || !Number.isFinite(deltaY)) return
    settings.panelTopRatio = panelTopRatioForY(dragStartY + deltaY)
    placePanelWindow(panel, store, settings.panelTopRatio)
  })
  ipcMain.on(IPC.panelDragEnd, () => {
    if (dragStartY === null) return
    dragStartY = null
    saveSettings(settings)
  })
  const resetPanelPosition = (): void => {
    dragStartY = null
    settings.panelTopRatio = null
    saveSettings(settings)
    sync()
  }
  ipcMain.on(IPC.panelResetPosition, resetPanelPosition)

  // Phase and teams come from League (detector), unless a dev/tester set the phase by hand.
  let autoDetect = true
  let leagueStatus: LeagueStatus = 'notRunning'
  let refreshTray = (): void => {}
  const applyDetection = ({ phase, roster }: Detection): void => {
    if (roster) store.setRoster(roster)
    store.setPhase(phase)
  }
  const detector = new LeagueDetector({
    onDetection: (detection) => {
      if (autoDetect) applyDetection(detection)
    },
    onStatus: (status) => {
      leagueStatus = status
      refreshTray()
    },
    log: isDev ? (message) => console.log(message) : undefined
  })
  const setManualPhase = (phase: Phase): void => {
    if (autoDetect) {
      autoDetect = false
      store.setRoster(MOCK_ROSTER)
    }
    store.setPhase(phase)
    refreshTray()
  }
  const setAutoDetect = (): void => {
    if (autoDetect) return
    autoDetect = true
    store.setRoster(detector.latest.roster ?? { self: null, allies: [], enemies: [] })
    store.setPhase(detector.latest.phase)
    refreshTray()
  }

  const keyboardOk = startKeyboardListener({
    onTab: (held) => store.setTabHeld(held),
    onHotkey: () => store.pressHotkey(),
    onDevPhase: phaseControls ? (index) => setManualPhase(PHASES[index]) : undefined
  })
  if (!keyboardOk && process.platform === 'darwin') {
    console.error(
      '[keyboard] On macOS, allow your terminal (or Electron) under System Settings → ' +
        'Privacy & Security → Accessibility and Input Monitoring, then restart.'
    )
  }

  refreshTray = createTray(store, {
    isDev,
    isTesterBuild,
    keyboardOk,
    leagueStatus: () => leagueStatus,
    isAutoDetect: () => autoDetect,
    setAutoDetect,
    setManualPhase,
    onResetPosition: resetPanelPosition
  })

  if (isDev) {
    console.log(
      '[dev] Phases are detected from League. To test without a game, set one by hand with ' +
        'Ctrl+Shift+1…5 (none, champSelect, loading, inGame, postGame) or the tray menu; ' +
        'tick "detect phase from League" in the tray to go back. F1 = hide/show or pin.'
    )
    const startPhase = import.meta.env.MAIN_VITE_DEV_START_PHASE
    if (isPhase(startPhase) && startPhase !== 'none') setManualPhase(startPhase)
  }

  detector.start()
  app.on('will-quit', () => detector.stop())
}

app.on('will-quit', stopKeyboardListener)

// The panel window is never closed by the user; keep running until Quit from the tray.
app.on('window-all-closed', () => {})

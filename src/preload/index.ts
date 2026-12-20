import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC, type OverlayApi, type OverlayState } from '@shared/types'

/**
 * The only bridge between the panel UI and the main process.
 * contextIsolation is on and nodeIntegration is off: the renderer sees exactly this API.
 */
const api: OverlayApi = {
  getState: () => ipcRenderer.invoke(IPC.getState) as Promise<OverlayState>,
  onState: (callback) => {
    const listener = (_event: IpcRendererEvent, state: OverlayState): void => callback(state)
    ipcRenderer.on(IPC.state, listener)
    return () => {
      ipcRenderer.removeListener(IPC.state, listener)
    }
  },
  toggleCard: (card) => ipcRenderer.send(IPC.toggleCard, card),
  closeCard: () => ipcRenderer.send(IPC.closeCard),
  openBuilds: () => ipcRenderer.send(IPC.openBuilds),
  startPanelDrag: () => ipcRenderer.send(IPC.panelDragStart),
  dragPanel: (deltaY) => ipcRenderer.send(IPC.panelDragMove, deltaY),
  endPanelDrag: () => ipcRenderer.send(IPC.panelDragEnd),
  resetPanelPosition: () => ipcRenderer.send(IPC.panelResetPosition)
}

contextBridge.exposeInMainWorld('overlay', api)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'

/**
 * Small local settings file in the app's user-data folder. Stays on this computer:
 * nothing here is ever sent anywhere (see COMPLIANCE.md).
 */
export interface Settings {
  /** Dragged panel position (fraction of the screen height), or null for the default. */
  panelTopRatio: number | null
}

const DEFAULTS: Settings = { panelTopRatio: null }

function settingsPath(): string {
  return join(app.getPath('userData'), 'settings.json')
}

export function loadSettings(): Settings {
  try {
    const raw: unknown = JSON.parse(readFileSync(settingsPath(), 'utf8'))
    const ratio = (raw as Partial<Settings> | null)?.panelTopRatio
    return {
      panelTopRatio: typeof ratio === 'number' && ratio >= 0 && ratio <= 1 ? ratio : null
    }
  } catch {
    // Missing or unreadable file: use defaults.
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings: Settings): void {
  try {
    const path = settingsPath()
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, JSON.stringify(settings, null, 2))
  } catch (error) {
    console.error('[settings] Could not save settings:', error)
  }
}

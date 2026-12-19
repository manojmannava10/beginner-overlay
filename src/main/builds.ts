import { shell } from 'electron'
import { buildsUrl } from './buildsUrl'

/** Opens the player's champion build page in the default browser. Only a link. */
export function openBuilds(championId: string): void {
  shell.openExternal(buildsUrl(championId)).catch((error) => {
    console.error('[builds] Could not open the browser:', error)
  })
}

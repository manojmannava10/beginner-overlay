import { useEffect, useState } from 'react'

const DDRAGON = 'https://ddragon.leagueoflegends.com'
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/

let versionPromise: Promise<string | null> | null = null

/** Latest Data Dragon version, or null if it can't be fetched (we fall back to placeholders). */
function fetchLatestVersion(): Promise<string | null> {
  versionPromise ??= fetch(`${DDRAGON}/api/versions.json`)
    .then((res) => (res.ok ? (res.json() as Promise<unknown>) : null))
    .then((versions) => {
      const latest = Array.isArray(versions) ? versions[0] : null
      return typeof latest === 'string' && VERSION_PATTERN.test(latest) ? latest : null
    })
    .catch((error) => {
      console.warn('[ddragon] Could not load versions.json, using placeholders.', error)
      return null
    })
  return versionPromise
}

/** undefined = still loading, null = unavailable, string = version. */
export function useDataDragonVersion(): string | null | undefined {
  const [version, setVersion] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let cancelled = false
    void fetchLatestVersion().then((v) => {
      if (!cancelled) setVersion(v)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return version
}

export function portraitUrl(version: string, championId: string): string {
  return `${DDRAGON}/cdn/${version}/img/champion/${encodeURIComponent(championId)}.png`
}

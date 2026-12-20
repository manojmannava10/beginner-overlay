import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Agent, request } from 'node:https'
import { parseClientCommandLine, parseInstallPath, parseLockfile, type LcuCredentials } from './parse'
import { RIOT_ROOT_CA } from './riotCa'

/**
 * HTTPS GETs to League's two local APIs. Requests only ever go to 127.0.0.1: nothing here leaves
 * the player's computer.
 *
 * - League Client API (LCU): port + password from the client's lockfile (or its command line).
 * - Live Client Data API: https://127.0.0.1:2999, no auth, only while a game is running.
 *
 * COMPLIANCE: read-only GETs. Never POST/PUT/PATCH/DELETE to the client, and never log the
 * password.
 */

const agent = new Agent({ ca: RIOT_ROOT_CA, keepAlive: true, maxSockets: 4 })
const MAX_BYTES = 2 * 1024 * 1024

/** The API answered, but not with 200 (e.g. 404 when there's no champ select session). */
export class HttpStatusError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`)
  }
}

export function getJson(port: number, path: string, options: { password?: string; timeoutMs: number }): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (options.password !== undefined) {
      headers['Authorization'] = `Basic ${Buffer.from(`riot:${options.password}`).toString('base64')}`
    }
    const req = request(
      { host: '127.0.0.1', port, path, method: 'GET', agent, headers, timeout: options.timeoutMs },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > MAX_BYTES) req.destroy(new Error('response too large'))
          else chunks.push(chunk)
        })
        res.on('end', () => {
          if (res.statusCode !== 200) return reject(new HttpStatusError(res.statusCode ?? 0))
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
          } catch {
            reject(new Error('invalid JSON'))
          }
        })
        res.on('error', reject)
      }
    )
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end()
  })
}

// ---------------------------------------------------------------------------------------------
// Finding the League client

export type { LcuCredentials }

/** Default install locations. Other locations are found from the running client's command line. */
const LOCKFILES: Partial<Record<NodeJS.Platform, string[]>> = {
  darwin: ['/Applications/League of Legends.app/Contents/LoL/lockfile'],
  win32: ['C:\\Riot Games\\League of Legends\\lockfile']
}

/** Where the Riot Client records League's install folder (works for custom install locations). */
function productSettingsPath(): string | null {
  const file = join('Metadata', 'league_of_legends.live', 'league_of_legends.live.product_settings.yaml')
  if (process.platform === 'win32') return join(process.env['ProgramData'] ?? 'C:\\ProgramData', 'Riot Games', file)
  if (process.platform === 'darwin') return join('/Users/Shared/Riot Games', file)
  return null
}

/** Lockfile paths to try: the recorded install folder first, then the default one. */
async function lockfilePaths(): Promise<string[]> {
  const paths: string[] = []
  const settings = productSettingsPath()
  if (settings) {
    try {
      const install = parseInstallPath(await readFile(settings, 'utf8'))
      if (install) {
        paths.push(process.platform === 'darwin' ? join(install, 'Contents', 'LoL', 'lockfile') : join(install, 'lockfile'))
      }
    } catch {
      // No Riot Client metadata; fall back to the default location.
    }
  }
  for (const path of LOCKFILES[process.platform] ?? []) if (!paths.includes(path)) paths.push(path)
  return paths
}

export async function lockfileCredentials(): Promise<LcuCredentials | null> {
  for (const path of await lockfilePaths()) {
    try {
      const creds = parseLockfile(await readFile(path, 'utf8'))
      if (creds) return creds
    } catch {
      // Not installed there, or the client isn't running (the lockfile only exists while it runs).
    }
  }
  return null
}

function run(file: string, args: string[]): Promise<string> {
  return new Promise((resolve) => {
    execFile(file, args, { windowsHide: true, timeout: 5000, maxBuffer: 8 * 1024 * 1024 }, (error, stdout) =>
      resolve(error ? '' : stdout)
    )
  })
}

/** Reads the running client's command line (works wherever League is installed). */
export async function processCredentials(): Promise<LcuCredentials | null> {
  const output =
    process.platform === 'win32'
      ? await run('powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          "Get-CimInstance Win32_Process -Filter \"Name='LeagueClientUx.exe'\" | Select-Object -ExpandProperty CommandLine"
        ])
      : await run('ps', ['-A', '-ww', '-o', 'args='])
  for (const line of output.split(/\r?\n/)) {
    if (!line.includes('LeagueClientUx')) continue
    const creds = parseClientCommandLine(line)
    if (creds) return creds
  }
  return null
}

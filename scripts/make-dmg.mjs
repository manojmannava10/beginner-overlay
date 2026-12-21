// Packs each built macOS .app (from `electron-builder --mac`, target "dir") into a .dmg with
// LZMA compression (ULMO, macOS 10.15+). electron-builder only offers weaker formats, and the
// smaller file stays under Vercel's 100 MB per-file upload limit. Used by `npm run dist:mac`.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const APP = 'Beginner Overlay.app'
const builds = [
  { dir: 'dist/mac-arm64', arch: 'arm64' },
  { dir: 'dist/mac', arch: 'x64' }
]

for (const { dir, arch } of builds) {
  const app = join(dir, APP)
  if (!existsSync(app)) {
    console.warn(`[dmg] skipped ${arch}: ${app} not found`)
    continue
  }
  // The disk image shows the app next to an Applications shortcut, to drag it across.
  const stage = mkdtempSync(join(tmpdir(), 'beginner-overlay-dmg-'))
  cpSync(app, join(stage, APP), { recursive: true, verbatimSymlinks: true })
  symlinkSync('/Applications', join(stage, 'Applications'))

  const out = `dist/Beginner-Overlay-${version}-mac-${arch}.dmg`
  rmSync(out, { force: true })
  execFileSync('hdiutil', ['create', '-quiet', '-volname', 'Beginner Overlay', '-srcfolder', stage, '-format', 'ULMO', '-o', out], {
    stdio: 'inherit'
  })
  rmSync(stage, { recursive: true, force: true })
  console.log(`[dmg] ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`)
}

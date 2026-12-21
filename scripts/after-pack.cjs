// electron-builder afterPack hook: fails the build if the packaged app contains anything besides
// the built app (out/), package.json, and node_modules/. This guards against packing the whole
// project folder, which would ship source, docs, and website/ (Vercel's local token, installers).
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const asar = require('@electron/asar')

const ALLOWED_TOP_LEVEL = new Set(['out', 'node_modules', 'package.json'])
// Never allowed anywhere in the package, even under node_modules.
const FORBIDDEN = /(^|\/)(\.env(\..*)?|\.vercel|\.git|website)(\/|$)/

exports.default = async function afterPack(context) {
  const resources =
    context.electronPlatformName === 'darwin'
      ? join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
      : join(context.appOutDir, 'resources')
  const archive = join(resources, 'app.asar')
  if (!existsSync(archive)) throw new Error(`[after-pack] ${archive} not found`)

  const entries = asar.listPackage(archive).map((p) => p.replace(/\\/g, '/').replace(/^\//, ''))
  const problems = entries.filter((p) => !ALLOWED_TOP_LEVEL.has(p.split('/')[0]) || FORBIDDEN.test(p))
  if (problems.length) {
    throw new Error(`[after-pack] Unexpected files in ${archive}:\n  ${problems.slice(0, 20).join('\n  ')}`)
  }
  console.log(`  • after-pack check passed (${entries.length} entries)  file=${archive}`)
}

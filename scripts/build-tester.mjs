// electron-vite build with the tester flag baked into the main bundle (see src/main/env.d.ts).
// Used by `npm run dist:win`. Sets the variable here so it works the same in cmd, PowerShell and sh.
import { execSync } from 'node:child_process'

execSync('electron-vite build', {
  stdio: 'inherit',
  env: { ...process.env, MAIN_VITE_TESTER_BUILD: 'true' }
})

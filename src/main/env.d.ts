/// <reference types="electron-vite/node" />

interface ImportMetaEnv {
  /** Dev only: starting phase (none | champSelect | loading | inGame | postGame). */
  readonly MAIN_VITE_DEV_START_PHASE?: string
  /**
   * 'true' in the Windows tester build (`npm run dist:win` sets it at build time).
   * Keeps the manual phase switcher (Ctrl+Shift+1…5 and the tray submenu, with mock teams) in the
   * packaged app, next to League detection. Plain `npm run build` leaves it unset.
   */
  readonly MAIN_VITE_TESTER_BUILD?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

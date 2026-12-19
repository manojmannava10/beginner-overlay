/// <reference types="electron-vite/node" />

interface ImportMetaEnv {
  /** Dev only: starting phase (none | champSelect | loading | inGame | postGame). */
  readonly MAIN_VITE_DEV_START_PHASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

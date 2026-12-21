import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LAYOUT } from '@shared/constants'
import { App } from './App'
// Fonts (both SIL Open Font License), bundled so the app needs no font downloads:
// Grenze Gotisch for display text (names, section titles), Cinzel for small labels.
import '@fontsource/grenze-gotisch/latin-600.css'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/cinzel/latin-700.css'
import './styles.css'

// Main sizes the window from the same constant, so the panel fits it exactly.
document.documentElement.style.setProperty('--panel-width', `${LAYOUT.panelWidth}px`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

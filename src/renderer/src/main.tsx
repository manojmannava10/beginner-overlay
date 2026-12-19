import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LAYOUT } from '@shared/constants'
import { App } from './App'
import './styles.css'

// Main sizes the window from the same constant, so the panel fits it exactly.
document.documentElement.style.setProperty('--panel-width', `${LAYOUT.panelWidth}px`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

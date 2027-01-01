import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/500.css'
import '@fontsource/eb-garamond/400-italic.css'
import App from './App.jsx'
import { startAnalytics } from './analytics.js'
import { VERNACULARS } from './config.js'
import { lettersReady } from './fonts.js'
import { UI } from './i18n.js'
import { loadSettings, parseLocation } from './settings.js'

// Views are counted only on the built site at its public address: not in
// development, nor on the previews of other branches.
if (import.meta.env.PROD && window.location.origin === import.meta.env.VITE_SITE_URL) {
  startAnalytics(import.meta.env.VITE_GOATCOUNTER_CODE)
}

// The language the reader opens in: Polish has letters of its own, in files
// of their own. The build asks for the others with the page (preloadFonts in
// vite.config.js), so they are here by now, or about to be.
const opening = parseLocation(window.location.hash)?.lang
const chosen = VERNACULARS.find(({ id }) => id === loadSettings().vernacular).lang
const sample = UI[opening ?? chosen].gospels.luke.full

lettersReady({ 400: sample, 'italic 400': sample, 500: 'a' }).then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})

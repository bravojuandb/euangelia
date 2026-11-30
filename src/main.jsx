import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/500.css'
import '@fontsource/eb-garamond/400-italic.css'
import './index.css'
import App from './App.jsx'
import { startAnalytics } from './analytics.js'

// Views are counted only on the built site at its public address: not in
// development, nor on the previews of other branches.
if (import.meta.env.PROD && window.location.origin === import.meta.env.VITE_SITE_URL) {
  startAnalytics(import.meta.env.VITE_GOATCOUNTER_CODE)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

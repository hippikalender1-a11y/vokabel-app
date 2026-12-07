import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import UpdateHinweis from './UpdateHinweis.jsx'
import InfoTafel from './InfoTafel.jsx'
import SpeicherWarnung from './SpeicherWarnung.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <UpdateHinweis />
    <SpeicherWarnung />
    <InfoTafel />
  </StrictMode>,
)

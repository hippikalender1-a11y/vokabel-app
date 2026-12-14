import './testmodus.js'   // 503: muss zuerst laufen (nur in der Testversion aktiv: eigener Speicher, Zeitreise)
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import UpdateHinweis from './UpdateHinweis.jsx'
import InfoTafel from './InfoTafel.jsx'
import SpeicherWarnung from './SpeicherWarnung.jsx'
import TestLeiste from './TestLeiste.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <UpdateHinweis />
    <SpeicherWarnung />
    <InfoTafel />
    {__TESTVERSION__ && <TestLeiste />}
  </StrictMode>,
)

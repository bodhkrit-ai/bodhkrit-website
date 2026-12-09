import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './ui/tokens.css'
import './ui/ui.css'
import './ui/video.css'
import './ui/graph.css'
import './ui/landing.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

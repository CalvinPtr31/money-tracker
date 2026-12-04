import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App.jsx'
import Splash from './components/Splash.jsx'
import { applyTheme, getTheme } from './lib/theme.js'

applyTheme(getTheme())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Splash />
  </StrictMode>,
)

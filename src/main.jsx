import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { prefs } from './utils/format.js'
document.documentElement.dataset.theme = prefs.theme
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js')
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)

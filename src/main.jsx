import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Note: intentionally not wrapped in <StrictMode> — several pages carry
// ported vanilla-DOM effects (event listeners, one-shot animations) that
// StrictMode's dev-mode double-invocation would run twice, which is purely
// a dev-time cosmetic issue but easy to avoid outright.
createRoot(document.getElementById('root')).render(<App />)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ReactLenis } from 'lenis/react'
import 'lenis/dist/lenis.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ReactLenis
      root
      options={{
        autoRaf: true,
        lerp: 0.09,
        smoothWheel: true,
        smoothKeyboard: true,
        wheelMultiplier: 0.95,
        respectReducedMotion: true,
      }}
    >
      <App />
    </ReactLenis>
  </StrictMode>
)

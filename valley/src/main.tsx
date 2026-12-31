import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/pixelify-sans'
import './world.css'
import './valley.css'
import { ValleyApp } from './ValleyApp'
import { resumeEdition } from '../../shared/editionTransition'

resumeEdition('valley')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ValleyApp />
  </StrictMode>,
)

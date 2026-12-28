import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { AppProviders } from './app/providers'
import { router } from './app/router'
import { preloadMapLibrary } from './features/attractions/mapLibrary'
import '@fontsource/marcellus/latin.css'
import '@fontsource/marcellus/latin-ext.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)

preloadMapLibrary()

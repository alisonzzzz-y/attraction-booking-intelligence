import { createBrowserRouter, Navigate } from 'react-router-dom'
import { App } from './App'
import { HomePage } from './HomePage'
import { PrivacyPage, TermsPage } from './LegalPages'
import { MethodologyPage } from './MethodologyPage'
import { NotFoundPage } from './NotFoundPage'
import { PhotoCreditsPage } from './PhotoCreditsPage'
import { ResultsPage } from './ResultsPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'methodology',
        element: <MethodologyPage />,
      },
      {
        // The dates were once chosen on a page of their own.
        path: 'plan',
        element: <Navigate replace to="/" />,
      },
      {
        // One route, so the list and the map stay while an attraction is open.
        path: 'results/:attractionId?',
        element: <ResultsPage />,
      },
      {
        path: 'terms',
        element: <TermsPage />,
      },
      {
        path: 'privacy',
        element: <PrivacyPage />,
      },
      {
        path: 'photo-credits',
        element: <PhotoCreditsPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])

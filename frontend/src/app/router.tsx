import { createBrowserRouter } from 'react-router-dom'
import { App } from './App'
import { HomePage } from './HomePage'
import { PrivacyPage, TermsPage } from './LegalPages'
import { MethodologyPage } from './MethodologyPage'
import { NotFoundPage } from './NotFoundPage'
import { PhotoCreditsPage } from './PhotoCreditsPage'
import { PlanPage } from './PlanPage'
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
        path: 'plan',
        element: <PlanPage />,
      },
      {
        path: 'results',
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

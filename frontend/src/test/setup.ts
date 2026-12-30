import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

vi.mock('maplibre-gl', () => import('./fakeMapLibrary'))

// The default of one second is too short on a busy computer.
configure({ asyncUtilTimeout: 5_000 })

// jsdom has no media queries. The tests behave like a computer with a mouse.
window.matchMedia ??= (media) =>
  ({ matches: false, media }) as unknown as MediaQueryList

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PrivacyPage, TermsPage } from '../app/LegalPages'

afterEach(cleanup)

describe('legal pages', () => {
  it('includes the Google Maps terms that the platform requires', () => {
    render(<TermsPage />, { wrapper: MemoryRouter })

    expect(
      screen.getByText(/includes Google Maps features and content/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Google Maps End User Additional Terms of Service',
      }),
    ).toHaveAttribute('href', 'https://maps.google.com/help/terms_maps/')
    expect(
      screen.getByRole('link', { name: 'Google Privacy Policy' }),
    ).toHaveAttribute('href', 'https://policies.google.com/privacy')
  })

  it('explains what is saved and that a trip link gives edit access', () => {
    render(<PrivacyPage />, { wrapper: MemoryRouter })

    expect(screen.getByText(/we store the city/)).toBeInTheDocument()
    expect(
      screen.getByText(/the messages you send go to OpenAI/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Anyone who has the trip link can view, change and delete/,
      ),
    ).toBeInTheDocument()
  })
})

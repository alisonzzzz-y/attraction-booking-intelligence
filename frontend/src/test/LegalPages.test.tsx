import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PrivacyPage, TermsPage } from '../app/LegalPages'

afterEach(cleanup)

describe('legal pages', () => {
  it('credits the map data and links the Google Maps terms', () => {
    render(<TermsPage />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('link', { name: 'OpenStreetMap contributors' }),
    ).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(screen.getByRole('link', { name: 'OpenFreeMap' })).toHaveAttribute(
      'href',
      'https://openfreemap.org/',
    )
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
      screen.getByText(/Map data loads in your browser from OpenFreeMap/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: "project's GitHub repository" }),
    ).toHaveAttribute(
      'href',
      'https://github.com/alisonzzzz-y/attraction-booking-intelligence/issues',
    )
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

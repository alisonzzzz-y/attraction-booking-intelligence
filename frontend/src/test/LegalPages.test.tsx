import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PrivacyPage, TermsPage } from '../app/LegalPages'

afterEach(cleanup)

describe('legal pages', () => {
  it('credits the map data', () => {
    render(<TermsPage />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('link', { name: 'OpenStreetMap contributors' }),
    ).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(screen.getByRole('link', { name: 'OpenFreeMap' })).toHaveAttribute(
      'href',
      'https://openfreemap.org/',
    )
  })

  it('says what is stored and where visitors can ask', () => {
    render(<PrivacyPage />, { wrapper: MemoryRouter })

    expect(screen.getByText(/We do not store your dates/)).toBeInTheDocument()
    // Saving is gone, but the trips from before are still there.
    expect(
      screen.getByText(/Those trips are still in our database/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Map data loads in your browser from OpenFreeMap/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: "project's GitHub repository" }),
    ).toHaveAttribute(
      'href',
      'https://github.com/alisonzzzz-y/attraction-booking-intelligence/issues',
    )
  })

  it.each([TermsPage, PrivacyPage])(
    'does not mention services that the site no longer uses',
    (Page) => {
      render(<Page />, { wrapper: MemoryRouter })
      expect(document.body).not.toHaveTextContent(
        /google|openai|viator|save trip/i,
      )
    },
  )
})

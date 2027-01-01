import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MethodologyPage } from '../app/MethodologyPage'

describe('MethodologyPage', () => {
  it('names every official page and says what we do not know', () => {
    render(
      <MemoryRouter>
        <MethodologyPage />
      </MemoryRouter>,
    )

    const checks = within(
      screen.getByRole('region', { name: 'When we last read each page' }),
    )
    // The Colosseum and the Domus Aurea share an official page.
    expect(checks.getAllByRole('listitem')).toHaveLength(9)
    expect(
      checks.getByRole('heading', { name: 'Colosseum and Domus Aurea' }),
    ).toBeInTheDocument()
    expect(checks.getByText('Checked 29 Oct 2026')).toBeInTheDocument()
    expect(
      checks.getByRole('link', { name: 'museivaticani.va' }),
    ).toHaveAttribute('href', expect.stringMatching(/^https:/))

    expect(
      screen.getByText(/They are not official deadlines or sell-out forecasts/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/does not mean that tickets are sold out/),
    ).toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HomePage } from '../app/HomePage'

describe('HomePage', () => {
  it('says what works today without presenting ticket data', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Plan the attractions that cannot wait.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'The Rome booking planner is ready to use.',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/local testing/)).not.toBeInTheDocument()
    expect(
      screen.getByText(/No live prices or availability/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Plan a Rome stay' }),
    ).toHaveAttribute('href', '/plan')
  })
})

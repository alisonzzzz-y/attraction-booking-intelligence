import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { HomePage } from '../app/HomePage'

function CurrentAddress() {
  const { pathname, search } = useLocation()
  return <p data-testid="address">{pathname + search}</p>
}

function renderHome(today = '2026-12-28') {
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<HomePage today={today} />} path="/" />
        <Route element={<CurrentAddress />} path="*" />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
})

describe('HomePage', () => {
  it('opens the booking dates for the stay in the sentence', async () => {
    const user = userEvent.setup()
    renderHome()

    expect(
      screen.getByRole('heading', { name: 'Know what to book first in Rome' }),
    ).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Arrival date'), {
      target: { value: '2027-08-10' },
    })
    // The stay keeps its length when the arrival moves past the departure.
    expect(screen.getByLabelText('Departure date')).toHaveValue('2027-08-15')
    expect(screen.getByText('10 August 2027')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )

    expect(screen.getByTestId('address')).toHaveTextContent(
      '/results?city=rome&stayStartDate=2027-08-10&stayEndDate=2027-08-15',
    )
  })

  it('explains a stay that cannot be planned', async () => {
    const user = userEvent.setup()
    renderHome()
    fireEvent.change(screen.getByLabelText('Departure date'), {
      target: { value: '2027-06-19' },
    })
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Departure must be on or after arrival.',
    )
  })

  it.each([
    ['2026-12-28', '20 to 25 June 2027'],
    ['2027-03-31', '20 to 25 June 2027'],
    ['2027-04-01', '20 to 25 June 2028'],
  ])('keeps the example ahead of today: %s', (today, stay) => {
    renderHome(today)
    const example = screen.getByRole('region', {
      name: 'One Rome trip, seven bookings to make',
    })
    expect(example).toHaveTextContent(`An example for a stay from ${stay}.`)
    expect(
      within(example)
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toEqual([
      'Book by 21 AprilVatican Museums',
      '21 MayColosseum, on sale, Borghese Gallery',
      '6 JuneDomus Aurea',
      "13 JuneCastel Sant'Angelo, Pantheon",
      '17 JuneCapitoline Museums',
    ])
  })

  it('names the official site and check date of all ten attractions', () => {
    renderHome()
    const checks = within(
      screen.getByRole('region', { name: 'Checked against the official page' }),
    )
    expect(checks.getAllByRole('listitem')).toHaveLength(9)
    expect(
      checks.getByRole('heading', { name: 'Colosseum and Domus Aurea' }),
    ).toBeInTheDocument()
    expect(checks.getByText('Checked 29 Oct 2026')).toBeInTheDocument()
    expect(
      checks.getByRole('link', { name: 'museivaticani.va' }),
    ).toHaveAttribute('href', expect.stringMatching(/^https:/))
    expect(
      checks.getByText(/We do not show live prices or ticket availability/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'My dates are flexible' }),
    ).toHaveAttribute('href', '/plan?dateMode=flexible')
  })
})

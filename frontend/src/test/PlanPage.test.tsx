import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PlanPage } from '../app/PlanPage'

function ResultsLocation() {
  const location = useLocation()
  return <div>Results location: {`${location.pathname}${location.search}`}</div>
}

afterEach(() => {
  cleanup()
})

describe('PlanPage', () => {
  it('rejects manually entered past dates even when native validation is disabled', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <PlanPage today="2026-09-16" />
      </MemoryRouter>,
    )
    await user.type(screen.getByLabelText('Arrival date'), '2026-09-10')
    await user.type(screen.getByLabelText('Departure date'), '2026-09-12')
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose an arrival date today or later.',
    )
  })
  it('keeps an exact thirty-one-day stay in a shareable results URL', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <Routes>
          <Route path="/plan" element={<PlanPage today="2026-08-19" />} />
          <Route path="/results" element={<ResultsLocation />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Arrival date'), '2026-09-01')
    await user.type(screen.getByLabelText('Departure date'), '2026-10-01')
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )

    expect(screen.getByText(/Results location:/)).toHaveTextContent(
      '/results?city=rome&stayStartDate=2026-09-01&stayEndDate=2026-10-01',
    )
  })

  it('keeps a flexible travel window explicit in the results URL', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <Routes>
          <Route path="/plan" element={<PlanPage today="2026-08-19" />} />
          <Route path="/results" element={<ResultsLocation />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByLabelText('My dates are flexible'))
    await user.selectOptions(screen.getByLabelText('Travel month'), '2026-09')
    await user.click(screen.getByLabelText('10 days'))
    await user.click(screen.getByLabelText('±2 days'))
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )

    expect(screen.getByText(/Results location:/)).toHaveTextContent(
      '/results?city=rome&stayStartDate=2026-09-01&stayEndDate=2026-09-12&dateMode=flexible&travelMonth=2026-09&tripLengthDays=10&lengthFlexDays=2',
    )
  })

  it('opens with flexible dates from the home page link', () => {
    render(
      <MemoryRouter initialEntries={['/plan?dateMode=flexible']}>
        <PlanPage today="2026-09-16" />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('radio', { name: 'My dates are flexible' }),
    ).toBeChecked()
    expect(screen.getByLabelText('Travel month')).toHaveValue('2026-09')
  })

  it('starts from the current dates and keeps the saved trip when they change', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter
        initialEntries={[
          '/plan?city=rome&dateMode=exact&stayStartDate=2026-09-01&stayEndDate=2026-09-05&tripId=trip-1',
        ]}
      >
        <Routes>
          <Route path="/plan" element={<PlanPage today="2026-08-19" />} />
          <Route path="/results" element={<ResultsLocation />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('Arrival date')).toHaveValue('2026-09-01')
    const departure = screen.getByLabelText('Departure date')
    expect(departure).toHaveValue('2026-09-05')
    expect(
      screen.getByText(/changing the dates of a saved trip/),
    ).toBeInTheDocument()

    await user.clear(departure)
    await user.type(departure, '2026-09-08')
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )
    expect(screen.getByText(/Results location:/)).toHaveTextContent(
      '/results?city=rome&stayStartDate=2026-09-01&stayEndDate=2026-09-08&tripId=trip-1&unsavedDates=1',
    )
  })

  it('starts from the current flexible window', () => {
    render(
      <MemoryRouter
        initialEntries={[
          '/plan?city=rome&dateMode=flexible&stayStartDate=2026-10-01&stayEndDate=2026-10-09&travelMonth=2026-10&tripLengthDays=7&lengthFlexDays=2',
        ]}
      >
        <PlanPage today="2026-08-19" />
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('My dates are flexible')).toBeChecked()
    expect(screen.getByLabelText('Travel month')).toHaveValue('2026-10')
    expect(screen.getByLabelText('7 days')).toBeChecked()
    expect(screen.getByLabelText('±2 days')).toBeChecked()
  })

  it('rejects a stay longer than thirty-one days', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <PlanPage today="2026-08-19" />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Arrival date'), '2026-09-01')
    await user.type(screen.getByLabelText('Departure date'), '2026-10-02')
    await user.click(
      screen.getByRole('button', { name: 'See my booking dates' }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose a Rome stay of 31 days or fewer.',
    )
  })
})

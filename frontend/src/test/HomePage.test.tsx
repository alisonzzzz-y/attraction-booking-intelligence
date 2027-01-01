import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

function bookingOrder() {
  return screen.getByRole('region', { name: 'Seven bookings before Rome' })
}

function bookingDates() {
  return within(bookingOrder())
    .getAllByRole('listitem')
    .map((step) => step.textContent)
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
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

  it.each([
    ['2027-06-20', '2027-06-19', 'Departure must be on or after arrival.'],
    ['2026-12-27', '2026-12-29', 'Choose an arrival date today or later.'],
    ['2027-06-20', '2027-07-21', 'Choose a Rome stay of 31 days or fewer.'],
    ['', '2027-06-25', 'Choose both your arrival and departure dates.'],
  ])(
    'explains a stay that cannot be planned: %s to %s',
    async (arrival, departure, problem) => {
      const user = userEvent.setup()
      renderHome()
      fireEvent.change(screen.getByLabelText('Arrival date'), {
        target: { value: arrival },
      })
      fireEvent.change(screen.getByLabelText('Departure date'), {
        target: { value: departure },
      })
      await user.click(
        screen.getByRole('button', { name: 'See my booking dates' }),
      )
      expect(screen.getByRole('alert')).toHaveTextContent(problem)
    },
  )

  it.each([
    ['2026-12-28', '20 to 25 June 2027'],
    ['2027-03-31', '20 to 25 June 2027'],
    ['2027-04-01', '20 to 25 June 2028'],
  ])('keeps the example ahead of today: %s', (today, stay) => {
    renderHome(today)
    expect(bookingOrder()).toHaveTextContent(`For a stay from ${stay}.`)
    expect(bookingDates()).toEqual([
      'Book by 21 AprilVatican Museums',
      '21 MayColosseum, on sale, Borghese Gallery',
      '6 JuneDomus Aurea',
      "13 JuneCastel Sant'Angelo, Pantheon",
      '17 JuneCapitoline Museums',
    ])
  })

  it('shows the booking order for the dates in the sentence', () => {
    renderHome()
    fireEvent.change(screen.getByLabelText('Arrival date'), {
      target: { value: '2027-08-10' },
    })
    expect(bookingOrder()).toHaveTextContent(
      'For a stay from 10 to 15 August 2027.',
    )
    expect(bookingDates()[0]).toBe('Book by 11 JuneVatican Museums')

    // Without a complete stay the example comes back.
    fireEvent.change(screen.getByLabelText('Departure date'), {
      target: { value: '' },
    })
    expect(bookingOrder()).toHaveTextContent('20 to 25 June 2027')

    fireEvent.change(screen.getByLabelText('Arrival date'), {
      target: { value: '2026-12-28' },
    })
    fireEvent.change(screen.getByLabelText('Departure date'), {
      target: { value: '2026-12-30' },
    })
    expect(bookingDates()).toHaveLength(1)
    expect(bookingDates()[0]).toMatch(/^Book now/)
  })

  it('opens the photo under the mouse and closes it again', () => {
    renderHome()
    const photos = [
      ...bookingOrder().querySelectorAll<HTMLElement>('.strip-photo'),
    ]
    const openNames = () =>
      photos
        .filter((photo) => photo.dataset.open)
        .map((photo) => photo.textContent)
    expect(photos).toHaveLength(7)
    expect(openNames()).toEqual([])

    fireEvent.mouseEnter(photos[1])
    expect(openNames()).toEqual(['ColosseumOn sale 21 May'])
    fireEvent.mouseEnter(photos[4])
    expect(openNames()).toEqual(["Castel Sant'AngeloBook by 13 June"])
    fireEvent.mouseLeave(photos[4].closest('.strip-photos')!)
    expect(openNames()).toEqual([])
  })

  it('works without the backend', () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    renderHome()
    expect(bookingDates()).toHaveLength(5)
    expect(fetch).not.toHaveBeenCalled()
  })
})

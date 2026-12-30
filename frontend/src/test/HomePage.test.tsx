import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Routes>
          <Route element={<HomePage today={today} />} path="/" />
          <Route element={<CurrentAddress />} path="*" />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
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

// The backend lists the walk-in attractions too.
const explainedNames = [
  ['vatican-museums-sistine-chapel', 'Vatican Museums'],
  ['colosseum-archaeological-park', 'Colosseum'],
  ['borghese-gallery', 'Borghese Gallery'],
  ['domus-aurea', 'Domus Aurea'],
  ['castel-sant-angelo', "Castel Sant'Angelo"],
  ['pantheon', 'Pantheon'],
  ['capitoline-museums', 'Capitoline Museums'],
  ['trevi-fountain', 'Trevi Fountain'],
]

function stubExplanation({
  mode = 'MODEL',
  order = explainedNames,
  status = 200,
}) {
  const fetchExplanation = vi.fn(() =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          mode,
          summary: 'Start with the Vatican Museums.',
          facts: order.map(([attractionId, attractionName]) => ({
            attractionId,
            attractionName,
            factualBasis: `Checked rule for ${attractionName}.`,
            checkedOn: '2026-12-22',
          })),
          boundaryNotice: 'No live availability.',
        }),
        { status, headers: { 'Content-Type': 'application/json' } },
      ),
    ),
  )
  vi.stubGlobal('fetch', fetchExplanation)
  return fetchExplanation
}

async function openExplanation() {
  const user = userEvent.setup()
  const explanation = screen.getByRole('group', { name: 'Why this order' })
  await user.click(within(explanation).getByText('Why this order'))
  return explanation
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

  it.each([
    ['MODEL', 'Written by AI from our checked official facts.'],
    ['TEMPLATE_FALLBACK', 'Generated from our booking rules, without AI.'],
  ])(
    'explains the order on request and says where the text came from: %s',
    async (mode, label) => {
      const fetchExplanation = stubExplanation({ mode })
      renderHome()
      expect(fetchExplanation).not.toHaveBeenCalled()

      const explanation = await openExplanation()
      expect(
        await within(explanation).findByText('Start with the Vatican Museums.'),
      ).toBeInTheDocument()
      expect(fetchExplanation).toHaveBeenCalledOnce()
      expect(explanation).toHaveTextContent(label)
      expect(within(explanation).getAllByRole('listitem')).toHaveLength(8)
    },
  )

  it.each([
    ['describes a different order', { order: [...explainedNames].reverse() }],
    ['fails', { status: 404 }],
  ])('keeps the dates when the explanation %s', async (_, response) => {
    stubExplanation(response)
    renderHome()
    const explanation = await openExplanation()
    expect(
      await within(explanation).findByText(/The explanation is not available/),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Start with the Vatican Museums.'),
    ).not.toBeInTheDocument()
    expect(bookingDates()).toHaveLength(5)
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

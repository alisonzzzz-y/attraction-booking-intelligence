import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ResultsPage } from '../app/ResultsPage'

const resultsRoute =
  '/results?city=rome&stayStartDate=2026-09-10&stayEndDate=2026-09-12'

function priority(
  attractionId: string,
  attractionName: string,
  bookingPriority: 'BOOK_FIRST' | 'BOOK_SOON' | 'CAN_WAIT' | 'UNKNOWN',
  timing:
    | 'AS_SOON_AS_VISIT_DATE_IS_FIXED'
    | 'BEFORE_FINALISING_DAILY_PLAN'
    | 'AFTER_HIGHER_PRIORITY_TICKETS'
    | 'CHECK_OFFICIAL_SOURCE',
  policy:
    | 'TIMED_RESERVATION_REQUIRED'
    | 'ADVANCE_BOOKING_RECOMMENDED'
    | 'NO_ADVANCE_RESERVATION_REQUIRED'
    | 'FREE_GENERAL_ENTRY'
    | 'OPTIONAL_PAID_AREA'
    | 'TICKET_REQUIRED_TIMING_UNKNOWN',
) {
  return {
    attractionId,
    attractionName,
    priority: bookingPriority,
    confidence: bookingPriority === 'UNKNOWN' ? 'LOW' : 'HIGH',
    timing,
    action:
      bookingPriority === 'BOOK_FIRST'
        ? 'Handle this ticket before flexible attractions.'
        : 'Keep this after higher-priority tickets.',
    explanation:
      bookingPriority === 'UNKNOWN'
        ? 'The verified source does not support an exact booking lead time.'
        : 'This recommendation follows the verified official reservation policy.',
    officialEvidence: {
      sourceType: 'OFFICIAL_OPERATOR',
      policy,
      factualBasis: `Verified official booking rule for ${attractionName}.`,
      details: { overview: `Official introduction to ${attractionName}.` },
      openingDays: {
        summary: 'Open Tuesday to Sunday.',
        closedDuringStay: ['2026-09-11'],
        sourceUrl: `https://official.example/${attractionId}/hours`,
        checkedOn: '2026-08-21',
      },
      sourceUrl: `https://official.example/${attractionId}`,
      bookingUrl: `https://booking.example/${attractionId}`,
      checkedOn: '2026-08-21',
    },
    ruleVersion: 'rome-official-policy-v1',
    calculatedAt: '2026-08-22T08:00:00Z',
  }
}

const priorityResponse = {
  city: 'Rome',
  stayStartDate: '2026-09-10',
  stayEndDate: '2026-09-12',
  priorities: [
    priority(
      'colosseum-archaeological-park',
      'Colosseum, Roman Forum and Palatine Hill',
      'BOOK_FIRST',
      'AS_SOON_AS_VISIT_DATE_IS_FIXED',
      'TIMED_RESERVATION_REQUIRED',
    ),
    priority(
      'borghese-gallery',
      'Borghese Gallery',
      'BOOK_FIRST',
      'AS_SOON_AS_VISIT_DATE_IS_FIXED',
      'TIMED_RESERVATION_REQUIRED',
    ),
    priority(
      'domus-aurea',
      'Domus Aurea',
      'BOOK_FIRST',
      'AS_SOON_AS_VISIT_DATE_IS_FIXED',
      'TIMED_RESERVATION_REQUIRED',
    ),
    priority(
      'capitoline-museums',
      'Capitoline Museums',
      'BOOK_SOON',
      'BEFORE_FINALISING_DAILY_PLAN',
      'ADVANCE_BOOKING_RECOMMENDED',
    ),
    priority(
      'castel-sant-angelo',
      "Castel Sant'Angelo",
      'BOOK_SOON',
      'BEFORE_FINALISING_DAILY_PLAN',
      'ADVANCE_BOOKING_RECOMMENDED',
    ),
    priority(
      'st-peters-basilica',
      "St. Peter's Basilica",
      'CAN_WAIT',
      'AFTER_HIGHER_PRIORITY_TICKETS',
      'FREE_GENERAL_ENTRY',
    ),
    priority(
      'baths-of-caracalla',
      'Baths of Caracalla',
      'CAN_WAIT',
      'AFTER_HIGHER_PRIORITY_TICKETS',
      'NO_ADVANCE_RESERVATION_REQUIRED',
    ),
    priority(
      'trevi-fountain',
      'Trevi Fountain',
      'CAN_WAIT',
      'AFTER_HIGHER_PRIORITY_TICKETS',
      'OPTIONAL_PAID_AREA',
    ),
    priority(
      'vatican-museums-sistine-chapel',
      'Vatican Museums and Sistine Chapel',
      'UNKNOWN',
      'CHECK_OFFICIAL_SOURCE',
      'TICKET_REQUIRED_TIMING_UNKNOWN',
    ),
    priority(
      'pantheon',
      'Pantheon',
      'UNKNOWN',
      'CHECK_OFFICIAL_SOURCE',
      'TICKET_REQUIRED_TIMING_UNKNOWN',
    ),
  ],
}

function renderResults(route = resultsRoute) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/results/:attractionId?" element={<ResultsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

// The link text depends on whether the attraction needs a booking.
function detailsOf(name: string) {
  return {
    name: (label: string) =>
      label === `How to book ${name}` || label === `Before you go to ${name}`,
  }
}

// Opens an attraction from the list and returns its page.
async function openDetails(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(await screen.findByRole('link', detailsOf(name)))
  return screen.findByRole('article')
}

function attractionNames() {
  return screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
}

// Only the backend says which attractions need no booking.
function officialDetails() {
  return screen.findByRole('heading', { name: /you can walk into$/ })
}

function ledgerDates() {
  return [...document.querySelectorAll('.ledger-date .display')].map(
    (date) => date.textContent,
  )
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Answers for the dates that the page asks for.
function successfulResponseFor(input: RequestInfo | URL) {
  const query = new URL(String(input), 'https://test.example').searchParams
  return jsonResponse({
    ...priorityResponse,
    stayStartDate: query.get('stayStartDate'),
    stayEndDate: query.get('stayEndDate'),
  })
}

function stubSuccess() {
  const fetchMock = vi.fn((input: RequestInfo | URL) =>
    Promise.resolve(successfulResponseFor(input)),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-08-01T10:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
})

describe('ResultsPage', () => {
  it('comes back to the same link in the list', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults()

    const detail = await openDetails(user, 'Pantheon')
    expect(document.title).toMatch(/^Pantheon \|/)
    const heading = within(detail).getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent('Pantheon')
    expect(heading).toHaveFocus()
    await user.click(
      within(detail).getByRole('link', { name: 'Back to all ten' }),
    )

    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.getByRole('link', detailsOf('Pantheon'))).toHaveFocus()
    expect(document.title).toMatch(/^Rome booking plan/)
  })

  it('opens an attraction from its own address', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults(resultsRoute.replace('/results', '/results/borghese-gallery'))

    const detail = await screen.findByRole('article')
    await user.click(
      within(detail).getByRole('link', { name: 'Back to all ten' }),
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'What each one needs' }),
    ).toBeInTheDocument()
  })

  it('says when an address is not one of our attractions', async () => {
    stubSuccess()
    renderResults(resultsRoute.replace('/results', '/results/eiffel-tower'))
    expect(
      await screen.findByRole('heading', { name: 'Attraction not found' }),
    ).toBeInTheDocument()
  })

  it.each([
    '/results?city=rome&stayStartDate=2026-02-30&stayEndDate=2026-03-02',
    '/results?city=rome&stayStartDate=2026-10-03&stayEndDate=2026-10-01',
    '/results?city=rome&stayStartDate=2026-10-01&stayEndDate=2026-12-01',
  ])(
    'rejects malformed travel parameters without making requests: %s',
    (route) => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      renderResults(route)
      expect(screen.getByText('Choose your stay first')).toBeInTheDocument()
      expect(fetch).not.toHaveBeenCalled()
    },
  )

  it('opens the links of saved and flexible trips with their dates', async () => {
    const fetchMock = stubSuccess()
    renderResults(
      `${resultsRoute}&dateMode=flexible&travelMonth=2026-09&tripLengthDays=3&lengthFlexDays=1&tripId=trip-123`,
    )
    await officialDetails()
    expect(screen.getByText('10 to 12 September 2026')).toBeInTheDocument()
    expect(attractionNames()).toHaveLength(10)
    // Nothing else is requested, so an old trip ID is never sent.
    expect(fetchMock.mock.calls.map(([input]) => input)).toEqual([
      '/api/v1/rome/booking-priorities?stayStartDate=2026-09-10&stayEndDate=2026-09-12',
    ])
  })

  it('changes the dates without leaving the page', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults()
    await user.click(screen.getByRole('button', { name: 'Change dates' }))

    const arrival = screen.getByLabelText('Arrival date')
    const departure = screen.getByLabelText('Departure date')
    expect(arrival).toHaveValue('2026-09-10')
    fireEvent.change(departure, { target: { value: '2026-10-20' } })
    await user.click(screen.getByRole('button', { name: 'Update' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose a Rome stay of 31 days or fewer.',
    )
    expect(screen.getByText('10 to 12 September 2026')).toBeInTheDocument()

    fireEvent.change(departure, { target: { value: '2026-09-12' } })
    // The stay keeps its length when the arrival moves past the departure.
    fireEvent.change(arrival, { target: { value: '2026-11-10' } })
    expect(departure).toHaveValue('2026-11-12')
    await user.click(screen.getByRole('button', { name: 'Update' }))

    expect(screen.getByText('10 to 12 November 2026')).toBeInTheDocument()
    expect(screen.queryByLabelText('Arrival date')).not.toBeInTheDocument()
    expect(ledgerDates()[0]).toBe('11 September')
    await officialDetails()
  })

  it('leaves the dates alone when the change is cancelled', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults()
    await user.click(screen.getByRole('button', { name: 'Change dates' }))
    fireEvent.change(screen.getByLabelText('Arrival date'), {
      target: { value: '2026-11-10' },
    })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('10 to 12 September 2026')).toBeInTheDocument()
    expect(screen.queryByLabelText('Arrival date')).not.toBeInTheDocument()
  })

  it('lists every attraction and shows its evidence on its own page', async () => {
    const user = userEvent.setup()
    const fetchMock = stubSuccess()

    renderResults()

    expect(
      await screen.findByRole('heading', { name: 'Pantheon' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Borghese Gallery' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Baths of Caracalla' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Capitoline Museums' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: /^(How to book|Before you go to)/ }),
    ).toHaveLength(10)
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'What each one needs',
      }),
    ).toBeInTheDocument()
    // The photos of the booking order are on the home page.
    expect(document.querySelector('.booking-strip')).toBeNull()
    expect(
      screen.getByRole('heading', { name: 'Three you can walk into' }),
    ).toBeInTheDocument()
    expect(attractionNames()).toEqual([
      'Vatican Museums and Sistine Chapel',
      'Colosseum, Roman Forum and Palatine Hill',
      'Borghese Gallery',
      'Domus Aurea',
      "Castel Sant'Angelo",
      'Pantheon',
      'Capitoline Museums',
      "St. Peter's Basilica",
      'Baths of Caracalla',
      'Trevi Fountain',
    ])
    const pantheon = within(await openDetails(user, 'Pantheon'))
    expect(pantheon.getByText('Book by 3 September 2026')).toBeInTheDocument()
    expect(
      pantheon.getByRole('heading', { name: 'Why 3 September' }),
    ).toBeInTheDocument()
    expect(
      pantheon.getByRole('link', { name: 'Open official booking' }),
    ).toHaveAttribute('href', 'https://booking.example/pantheon')
    expect(
      pantheon.getByRole('link', { name: 'Official source' }),
    ).toHaveAttribute('href', 'https://official.example/pantheon')
    expect(
      pantheon.getByText('Verified official booking rule for Pantheon.'),
    ).toBeInTheDocument()
    await user.click(pantheon.getByRole('link', { name: 'Back to all ten' }))

    const colosseum = within(
      await openDetails(user, 'Colosseum, Roman Forum and Palatine Hill'),
    )
    expect(
      colosseum.getByRole('heading', { name: 'One ticket, all three places' }),
    ).toBeInTheDocument()
    await user.click(colosseum.getByRole('link', { name: 'Back to all ten' }))

    const vatican = within(
      await openDetails(user, 'Vatican Museums and Sistine Chapel'),
    )
    expect(
      vatican.getByRole('heading', { name: 'One ticket, both places' }),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/rome/booking-priorities?stayStartDate=2026-09-10&stayEndDate=2026-09-12',
      {
        headers: { Accept: 'application/json' },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('lists all attractions at once and keeps their order when priorities arrive', async () => {
    let deliverPriorities: () => void = () => undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        String(input).includes('/booking-priorities?')
          ? new Promise<Response>((resolve) => {
              deliverPriorities = () => resolve(successfulResponseFor(input))
            })
          : new Promise<Response>(() => undefined),
      ),
    )
    renderResults()

    // No waiting here: the list must be part of the first render.
    const namesBefore = attractionNames()
    expect(namesBefore).toHaveLength(10)
    // Our own dates do not wait for the backend.
    const datesBefore = ledgerDates()
    expect(datesBefore).toEqual([
      'Book now',
      '11 August',
      '11 August',
      '27 August',
      '3 September',
      '3 September',
      '7 September',
      'Walk in',
      'Walk in',
      'Walk in',
    ])
    expect(document.body).not.toHaveTextContent(
      /checking|no date yet|loading the official|waking up/i,
    )

    deliverPriorities()
    await officialDetails()
    expect(attractionNames()).toEqual(namesBefore)
    // The last three move to their own section.
    expect(ledgerDates()).toEqual(datesBefore.slice(0, 7))
  })

  it('leaves out the date column when the stay has started', async () => {
    renderResults(
      '/results?city=rome&stayStartDate=2026-07-30&stayEndDate=2026-08-05',
    )
    expect(
      await screen.findByText('The first day of this stay has passed.'),
    ).toBeInTheDocument()
    expect(document.querySelector('.ledger-date')).toBeNull()
    expect(document.querySelector('.ledger')).not.toHaveTextContent(
      /no date yet/i,
    )
  })

  it('recovers the booking order by itself after a temporary 503', async () => {
    let requests = 0
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).includes('/booking-priorities?')) {
          requests += 1
          if (requests === 1) return Promise.resolve(jsonResponse({}, 503))
        }
        return Promise.resolve(successfulResponseFor(input))
      }),
    )

    renderResults()
    await officialDetails()
    expect(requests).toBe(2)
  })

  it('turns low-urgency official rules into practical same-day guidance', async () => {
    stubSuccess()

    renderResults()

    await officialDetails()
    const stPetersCard = (
      await screen.findByRole('heading', {
        name: "St. Peter's Basilica",
      })
    ).closest('li')
    const caracallaCard = screen
      .getByRole('heading', { name: 'Baths of Caracalla' })
      .closest('li')
    const treviCard = screen
      .getByRole('heading', { name: 'Trevi Fountain' })
      .closest('li')

    expect(stPetersCard).not.toBeNull()
    expect(caracallaCard).not.toBeNull()
    expect(treviCard).not.toBeNull()
    expect(
      await within(stPetersCard as HTMLElement).findByText(/^Free entry/),
    ).toBeInTheDocument()
    expect(
      within(caracallaCard as HTMLElement).getByText(
        /^No advance booking needed/,
      ),
    ).toBeInTheDocument()
    expect(
      within(treviCard as HTMLElement).getByText(/^Free from outside/),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('No advance booking deadline'),
    ).not.toBeInTheDocument()
  })

  it('keeps our own dates when the official details cannot be loaded', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse({}, 400)))
    vi.stubGlobal('fetch', fetchMock)
    renderResults()

    expect(
      await screen.findByText(
        'The official details are temporarily unavailable.',
      ),
    ).toBeInTheDocument()
    const detail = await openDetails(user, 'Trevi Fountain')
    expect(within(detail).getByText('Walk in')).toBeInTheDocument()
    expect(
      within(detail).getByRole('heading', { name: 'Why you can wait' }),
    ).toBeInTheDocument()
    await user.click(
      within(detail).getByRole('link', { name: 'Back to all ten' }),
    )
    const pantheon = await openDetails(user, 'Pantheon')
    expect(within(pantheon).getByText('Why 3 September')).toBeInTheDocument()
    expect(within(pantheon).getByRole('alert')).toHaveTextContent(
      'The official details are temporarily unavailable.',
    )

    // The attraction page can ask again by itself.
    stubSuccess()
    await user.click(
      within(pantheon).getByRole('button', { name: 'Try again' }),
    )
    expect(
      await within(pantheon).findByText(
        'Verified official booking rule for Pantheon.',
      ),
    ).toBeInTheDocument()
  })

  it('keeps the verified Rome catalogue and map area when every API fails', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 503))),
    )

    renderResults()

    await act(() => vi.advanceTimersByTimeAsync(6_000))
    expect(
      screen.queryByText(/The server may be waking up/),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('The official details are temporarily unavailable.'),
    ).not.toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(120_000))
    expect(
      screen.getByText('The official details are temporarily unavailable.'),
    ).toBeInTheDocument()
    // Every card says something, also without the backend.
    expect(ledgerDates()).toHaveLength(10)
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: /^(How to book|Before you go to)/ }),
    ).toHaveLength(10)
    expect(
      screen.getByLabelText('Map showing verified Rome attraction locations'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('No attraction evidence was returned.'),
    ).not.toBeInTheDocument()
  })

  it('shows the API introduction and a credited photo for every attraction', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults()

    for (const attraction of priorityResponse.priorities) {
      const detail = await openDetails(user, attraction.attractionName)
      expect(
        within(detail).getByText(attraction.officialEvidence.details.overview),
      ).toBeVisible()
      const photo = within(detail).getByRole('figure')
      expect(within(photo).getByRole('img')).toBeVisible()
      expect(within(photo).getAllByRole('link')).toHaveLength(2)
      await user.click(
        within(detail).getByRole('link', { name: 'Back to all ten' }),
      )
    }
  }, 15_000)

  it('keeps introductions and photos available when all backend requests fail', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 503))),
    )
    renderResults()
    const detail = await openDetails(user, 'Pantheon')
    expect(
      within(detail).getByText('A preserved ancient Roman monument.'),
    ).toBeVisible()
    expect(within(detail).getByText('Why 3 September')).toBeVisible()
    expect(detail).not.toHaveTextContent(/checking the date/i)
    expect(within(detail).getAllByRole('img')).toHaveLength(1)
    expect(
      within(detail).getByRole('link', { name: 'Open official site' }),
    ).toHaveAttribute('href', expect.stringMatching(/^https:/))
  })

  it('uses the local introduction with older API responses that omit details', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).includes('/booking-priorities?')) {
          return Promise.resolve(
            jsonResponse({
              ...priorityResponse,
              priorities: priorityResponse.priorities.map((item) => ({
                ...item,
                officialEvidence: {
                  ...item.officialEvidence,
                  details: undefined,
                },
              })),
            }),
          )
        }
        return Promise.resolve(successfulResponseFor(input))
      }),
    )
    renderResults()
    const detail = await openDetails(user, 'Pantheon')
    expect(
      within(detail).getByText('A preserved ancient Roman monument.'),
    ).toBeVisible()
    expect(
      within(detail).getByRole('link', { name: /Open official booking/ }),
    ).toBeVisible()
  })

  it('shows standard future release dates and booking targets in cards and details', async () => {
    const user = userEvent.setup()
    stubSuccess()
    renderResults(
      '/results?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25',
    )
    expect(await screen.findByText('21 April')).toBeVisible()
    expect(
      screen.getByText(/except the Colosseum, which follows its official/),
    ).toBeVisible()
    expect(screen.getByText('Official sale date')).toBeVisible()
    expect(screen.getByText('Our estimate, 60 days ahead')).toBeVisible()
    // In the rows of the Castel and the Pantheon.
    expect(screen.getAllByText('13 June')).toHaveLength(2)
    expect(screen.queryByText('Book now')).not.toBeInTheDocument()
    const detail = await openDetails(user, 'Pantheon')
    expect(within(detail).getByText('Book by 13 June 2027')).toBeVisible()
    expect(
      within(detail).getByText(/We count back from 20 Jun 2027/),
    ).toBeInTheDocument()
    cleanup()
    renderResults(
      '/results?city=rome&stayStartDate=2027-07-20&stayEndDate=2027-07-25',
    )
    expect(await screen.findByText('21 May')).toBeVisible()
    expect(screen.getAllByText('20 June')).toHaveLength(2)
    expect(screen.getAllByText('13 July')).toHaveLength(2)
  })

  it('shows closing days within the stay and flags an old official check', async () => {
    const user = userEvent.setup()
    stubSuccess()

    renderResults()
    await officialDetails()
    const detail = await openDetails(user, 'Pantheon')
    const openingDays = within(detail).getByRole('region', {
      name: 'Closed on Friday',
    })
    expect(
      within(openingDays)
        .getAllByRole('listitem')
        .map((day) => day.textContent),
    ).toEqual(['10ThursdayOpen', '11FridayClosed', '12SaturdayOpen'])
    expect(openingDays).toHaveTextContent('checked 21 Aug 2026')
    expect(
      within(openingDays).getByRole('link', { name: 'Official opening days' }),
    ).toHaveAttribute('href', 'https://official.example/pantheon/hours')
    expect(
      within(detail).queryByText(/more than 90 days ago/),
    ).not.toBeInTheDocument()

    await user.click(
      within(detail).getByRole('link', { name: 'Back to all ten' }),
    )
    vi.setSystemTime(new Date('2026-11-20T10:00:00Z'))
    expect(
      within(await openDetails(user, 'Pantheon')).getByText(
        /more than 90 days ago/,
      ),
    ).toBeInTheDocument()
  })

  it('does not request evidence without a complete Rome query', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    renderResults('/results')

    expect(
      screen.getByRole('heading', { name: 'Choose your stay first' }),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

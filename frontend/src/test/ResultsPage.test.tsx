import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlanPage } from '../app/PlanPage'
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

const ticketResponse = {
  city: 'Rome',
  provider: 'viator',
  environment: 'SANDBOX',
  partialFailure: false,
  attractions: [
    {
      id: 'pantheon',
      name: 'Pantheon',
      offeringType: 'TICKET_PRODUCT',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 17, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-19T08:00:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
    {
      id: 'borghese-gallery',
      name: 'Borghese Gallery',
      offeringType: 'TICKET_WITH_AUDIO_GUIDE',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 29, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-19T08:00:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
    {
      id: 'colosseum-archaeological-park',
      name: 'Colosseum Archaeological Park',
      offeringType: 'GUIDED_TOUR',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 49, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-19T08:00:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
    {
      id: 'vatican-museums-sistine-chapel',
      name: 'Vatican Museums and Sistine Chapel',
      offeringType: 'TICKET_PRODUCT',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 69, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-20T08:00:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
    {
      id: 'baths-of-caracalla',
      name: 'Baths of Caracalla',
      offeringType: 'TICKET_WITH_AUDIO_GUIDE',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 15, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-21T08:00:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
    {
      id: 'capitoline-museums',
      name: 'Capitoline Museums',
      offeringType: 'TICKET_PRODUCT',
      availabilityStatus: 'SCHEDULED',
      reservationRequirement: 'UNKNOWN',
      prices: [{ amount: 30, currency: 'EUR', kind: 'FROM' }],
      source: {
        provider: 'viator',
        environment: 'SANDBOX',
        retrievedAt: '2026-08-21T08:30:00Z',
        freshness: 'FRESH',
        referenceUrl: null,
      },
    },
  ],
  errors: [],
}

const placeResponse = {
  city: 'Rome',
  source: 'google-places',
  attractions: [
    {
      attractionId: 'pantheon',
      componentId: 'pantheon',
      placeId: 'ChIJqUCGZ09gLxMRLM42IPpl0co',
      name: 'Pantheon',
      formattedAddress: 'Piazza della Rotonda, 00186 Roma RM, Italy',
      location: { latitude: 41.898_610_8, longitude: 12.476_872_9 },
      googleMapsUri: 'https://maps.google.com/?cid=example',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-19T08:01:00Z',
    },
    {
      attractionId: 'borghese-gallery',
      componentId: 'borghese-gallery',
      placeId: 'ChIJq-bXVgRhLxMRv3vgOXaktBs',
      name: 'Galleria Borghese',
      formattedAddress: 'Piazzale Scipione Borghese, 5, 00197 Roma RM, Italy',
      location: { latitude: 41.914_231, longitude: 12.492_143 },
      googleMapsUri: 'https://maps.google.com/?cid=borghese-example',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-19T08:01:00Z',
    },
    {
      attractionId: 'colosseum-archaeological-park',
      componentId: 'colosseum',
      placeId: 'ChIJrRMgU7ZhLxMRxAOFkC7I8Sg',
      name: 'Colosseum',
      formattedAddress: 'Piazza del Colosseo, 1, 00184 Roma RM, Italy',
      location: { latitude: 41.890_21, longitude: 12.492_231 },
      googleMapsUri: 'https://maps.google.com/?cid=colosseum',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-19T08:01:00Z',
    },
    {
      attractionId: 'baths-of-caracalla',
      componentId: 'baths-of-caracalla',
      placeId: 'ChIJ1YU-M85hLxMR3Jhb6gZAK2o',
      name: 'Baths of Caracalla',
      formattedAddress: 'Viale delle Terme di Caracalla, 00153 Roma RM, Italy',
      location: { latitude: 41.879_038_2, longitude: 12.492_439_4 },
      googleMapsUri: 'https://maps.google.com/?cid=baths-of-caracalla',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:01:00Z',
    },
    {
      attractionId: 'vatican-museums-sistine-chapel',
      componentId: 'vatican-museums',
      placeId: 'ChIJKcGbg2NgLxMRthZkUqDs4M8',
      name: 'Vatican Museums',
      formattedAddress: '00120, Vatican City',
      location: { latitude: 41.906_487_8, longitude: 12.453_641_3 },
      googleMapsUri: 'https://maps.google.com/?cid=vatican-museums',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-20T08:01:00Z',
    },
    {
      attractionId: 'vatican-museums-sistine-chapel',
      componentId: 'sistine-chapel',
      placeId: 'ChIJ268jxWVgLxMRIj61f4fIFqs',
      name: 'Sistine Chapel',
      formattedAddress: '00120, Vatican City',
      location: { latitude: 41.902_946_8, longitude: 12.454_483_5 },
      googleMapsUri: 'https://maps.google.com/?cid=sistine-chapel',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-20T08:01:00Z',
    },
    {
      attractionId: 'colosseum-archaeological-park',
      componentId: 'roman-forum',
      placeId: 'ChIJ782pg7NhLxMR5n3swAdAkfo',
      name: 'Roman Forum',
      formattedAddress: 'Via della Salara Vecchia, 5/6, 00186 Roma RM, Italy',
      location: { latitude: 41.892_462, longitude: 12.485_325 },
      googleMapsUri: 'https://maps.google.com/?cid=roman-forum',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-19T08:01:00Z',
    },
    {
      attractionId: 'colosseum-archaeological-park',
      componentId: 'palatine-hill',
      placeId: 'ChIJowJff7VhLxMRLmHQKoSniFE',
      name: 'Palatine Hill',
      formattedAddress: '00186 Rome, Metropolitan City of Rome Capital, Italy',
      location: { latitude: 41.889_423, longitude: 12.487_466 },
      googleMapsUri: 'https://maps.google.com/?cid=palatine-hill',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-19T08:01:00Z',
    },
    {
      attractionId: 'capitoline-museums',
      componentId: 'capitoline-museums',
      placeId: 'ChIJ8-wGeU9gLxMR--zJtnpGod4',
      name: 'Capitoline Museums',
      formattedAddress: 'Piazza del Campidoglio, 1, 00186 Roma RM, Italy',
      location: { latitude: 41.892_942_8, longitude: 12.482_557_7 },
      googleMapsUri: 'https://maps.google.com/?cid=capitoline-museums',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:31:00Z',
    },
    {
      attractionId: 'st-peters-basilica',
      componentId: 'st-peters-basilica',
      placeId: 'ChIJWZsUt2FgLxMRg1KHzXfwS3I',
      name: "Saint Peter's Basilica",
      formattedAddress: 'Piazza San Pietro, 00120 Citta del Vaticano',
      location: { latitude: 41.902_166_7, longitude: 12.453_936_7 },
      googleMapsUri: 'https://maps.google.com/?cid=st-peters-basilica',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:31:00Z',
    },
    {
      attractionId: 'castel-sant-angelo',
      componentId: 'castel-sant-angelo',
      placeId: 'ChIJ0aTnEYeKJRMRiUF95xwRbDY',
      name: "Castel Sant'Angelo",
      formattedAddress: 'Lungotevere Castello, 50, 00193 Roma RM, Italy',
      location: { latitude: 41.903_063_2, longitude: 12.466_276 },
      googleMapsUri: 'https://maps.google.com/?cid=castel-sant-angelo',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:31:00Z',
    },
    {
      attractionId: 'domus-aurea',
      componentId: 'domus-aurea',
      placeId: 'ChIJp-3oaLdhLxMRS_bYIp1GB8w',
      name: 'Domus Aurea',
      formattedAddress: 'Via della Domus Aurea, 1, 00184 Roma RM, Italy',
      location: { latitude: 41.891_076, longitude: 12.495_715 },
      googleMapsUri: 'https://maps.google.com/?cid=domus-aurea',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:31:00Z',
    },
    {
      attractionId: 'trevi-fountain',
      componentId: 'trevi-fountain',
      placeId: 'ChIJ1UCDJ1NgLxMRtrsCzOHxdvY',
      name: 'Trevi Fountain',
      formattedAddress: 'Piazza di Trevi, 00187 Roma RM, Italy',
      location: { latitude: 41.900_932_5, longitude: 12.483_313 },
      googleMapsUri: 'https://maps.google.com/?cid=trevi-fountain',
      businessStatus: 'OPERATIONAL',
      retrievedAt: '2026-08-21T08:31:00Z',
    },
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
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/plan" element={<PlanPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function successfulResponseFor(input: RequestInfo | URL) {
  const url = String(input)
  if (url.includes('/booking-priorities?')) {
    return jsonResponse(priorityResponse)
  }
  if (url.endsWith('/places')) {
    return jsonResponse(placeResponse)
  }
  return jsonResponse(ticketResponse)
}

function savedTripResponse(
  id: string,
  attractionIds: string[],
  overrides: Record<string, unknown> = {},
) {
  return {
    id,
    city: 'Rome',
    dateMode: 'EXACT',
    stayStartDate: '2026-09-10',
    stayEndDate: '2026-09-12',
    attractionIds,
    createdAt: '2026-08-01T10:00:00Z',
    updatedAt: '2026-08-01T10:00:00Z',
    ...overrides,
  }
}

const bookingOrderNames = [
  ['vatican-museums-sistine-chapel', 'Vatican Museums and Sistine Chapel'],
  ['colosseum-archaeological-park', 'Colosseum, Roman Forum and Palatine Hill'],
  ['borghese-gallery', 'Borghese Gallery'],
  ['domus-aurea', 'Domus Aurea'],
  ['castel-sant-angelo', "Castel Sant'Angelo"],
  ['pantheon', 'Pantheon'],
  ['capitoline-museums', 'Capitoline Museums'],
  ['st-peters-basilica', "St. Peter's Basilica"],
  ['baths-of-caracalla', 'Baths of Caracalla'],
  ['trevi-fountain', 'Trevi Fountain'],
]

function stubWithExplanation(
  mode: 'MODEL' | 'TEMPLATE_FALLBACK',
  order = bookingOrderNames,
) {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(
        String(input).includes('/booking-explanation?')
          ? jsonResponse({
              mode,
              summary: 'Start with the Vatican Museums.',
              facts: order.map(([attractionId, attractionName]) => ({
                attractionId,
                attractionName,
                factualBasis: `Checked rule for ${attractionName}.`,
                checkedOn: '2026-12-22',
              })),
              boundaryNotice: 'No live availability.',
            })
          : successfulResponseFor(input),
      ),
    ),
  )
}

function responseWithAdditionalAttractions(input: RequestInfo | URL) {
  const url = String(input)

  if (url.includes('/booking-priorities?')) {
    return jsonResponse({
      ...priorityResponse,
      priorities: [
        ...priorityResponse.priorities,
        priority(
          'trajan-markets',
          "Trajan's Markets",
          'CAN_WAIT',
          'AFTER_HIGHER_PRIORITY_TICKETS',
          'NO_ADVANCE_RESERVATION_REQUIRED',
        ),
        priority(
          'villa-doria-pamphilj',
          'Villa Doria Pamphilj',
          'CAN_WAIT',
          'AFTER_HIGHER_PRIORITY_TICKETS',
          'NO_ADVANCE_RESERVATION_REQUIRED',
        ),
      ],
    })
  }

  return successfulResponseFor(input)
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
  it('returns focus to the details trigger after the dialog closes', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )
    renderResults()

    const trigger = await screen.findByRole('button', {
      name: 'View details for Pantheon',
    })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    await user.click(
      within(dialog).getByRole('button', {
        name: 'Close details for Pantheon',
      }),
    )

    expect(trigger).toHaveFocus()
  })

  it.each([
    `${resultsRoute}&dateMode=flexible&travelMonth=2026-99&tripLengthDays=5&lengthFlexDays=1`,
    '/results?city=rome&stayStartDate=2026-02-30&stayEndDate=2026-03-02',
    '/results?city=rome&stayStartDate=2026-10-03&stayEndDate=2026-10-01',
    '/results?city=rome&stayStartDate=2026-10-01&stayEndDate=2026-12-01',
  ])(
    'rejects malformed travel parameters without making requests: %s',
    (route) => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      renderResults(route)
      expect(screen.getByText('Choose your stay first.')).toBeInTheDocument()
      expect(fetch).not.toHaveBeenCalled()
    },
  )

  it('restores saved attractions from the Trip API', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input).endsWith('/api/v1/trips/trip-123')) {
        return Promise.resolve(
          jsonResponse(savedTripResponse('trip-123', ['pantheon'])),
        )
      }
      return Promise.resolve(successfulResponseFor(input))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderResults('/results?tripId=trip-123')
    expect(
      await screen.findByRole('button', { name: 'Remove Pantheon' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Save Borghese Gallery' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('recovers a saved trip when the sleeping backend fails at first', async () => {
    let tripRequests = 0
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).endsWith('/api/v1/trips/trip-123')) {
          tripRequests += 1
          return Promise.resolve(
            tripRequests === 1
              ? jsonResponse({}, 503)
              : jsonResponse(savedTripResponse('trip-123', ['pantheon'])),
          )
        }
        return Promise.resolve(successfulResponseFor(input))
      }),
    )

    renderResults('/results?tripId=trip-123')
    expect(screen.getByText('Loading saved trip...')).toBeInTheDocument()
    expect(
      await screen.findByRole(
        'button',
        { name: 'Remove Pantheon' },
        { timeout: 3_000 },
      ),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(tripRequests).toBe(2)
  })

  it('says a trip was not found only when the API returns 404', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse({}, 404)))
    vi.stubGlobal('fetch', fetchMock)

    renderResults('/results?tripId=missing')
    expect(
      await screen.findByRole('heading', { name: 'Saved trip not found.' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('lets the user retry a trip that could not be loaded', async () => {
    const user = userEvent.setup()
    let failing = true
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).endsWith('/api/v1/trips/trip-123')) {
          return Promise.resolve(
            failing
              ? jsonResponse({}, 400)
              : jsonResponse(savedTripResponse('trip-123', ['pantheon'])),
          )
        }
        return Promise.resolve(successfulResponseFor(input))
      }),
    )

    renderResults('/results?tripId=trip-123')
    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(
      screen.getByText(/It does not mean your trip was deleted/),
    ).toBeInTheDocument()
    failing = false
    await user.click(retry)
    expect(
      await screen.findByRole('button', { name: 'Remove Pantheon' }),
    ).toBeInTheDocument()
  })

  it('updates the same trip after its dates are changed', async () => {
    const user = userEvent.setup()
    const requests: { url: string; method: string; body?: string }[] = []
    let stored = savedTripResponse('trip-123', ['pantheon'])
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (url.includes('/api/v1/trips')) {
          requests.push({
            url,
            method: init?.method ?? 'GET',
            body: init?.body as string | undefined,
          })
          if (init?.method === 'PUT') {
            stored = { ...stored, ...JSON.parse(init.body as string) }
          }
          return Promise.resolve(jsonResponse(stored))
        }
        return Promise.resolve(successfulResponseFor(input))
      }),
    )

    renderResults('/results?tripId=trip-123')
    await user.click(
      await screen.findByRole('button', { name: 'Save Borghese Gallery' }),
    )
    await user.click(screen.getByRole('link', { name: 'Change dates' }))

    const departure = screen.getByLabelText('Departure date')
    expect(departure).toHaveValue('2026-09-12')
    await user.clear(departure)
    await user.type(departure, '2026-09-15')
    await user.click(
      screen.getByRole('button', { name: 'Find Rome attractions' }),
    )

    expect(
      await screen.findByText('These new dates are not saved yet.'),
    ).toBeInTheDocument()
    expect(screen.getByText('2026-09-15')).toBeInTheDocument()
    expect(screen.getByText('2 selected for this trip')).toBeInTheDocument()

    await user.click(
      await screen.findByRole('button', { name: 'Save changes' }),
    )
    expect(
      await screen.findByText('Trip saved with 2 attractions.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByText('These new dates are not saved yet.'),
      ).not.toBeInTheDocument(),
    )

    const writes = requests.filter((request) => request.method !== 'GET')
    expect(writes).toHaveLength(1)
    expect(writes[0]).toMatchObject({
      method: 'PUT',
      url: '/api/v1/trips/trip-123',
    })
    expect(JSON.parse(writes[0].body!)).toMatchObject({
      stayEndDate: '2026-09-15',
      attractionIds: ['pantheon', 'borghese-gallery'],
    })
  })

  it('deletes a saved trip only after confirmation', async () => {
    const user = userEvent.setup()
    const deletes: string[] = []
    let failing = true
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (init?.method === 'DELETE') {
          deletes.push(url)
          return Promise.resolve(
            failing
              ? jsonResponse({}, 503)
              : new Response(null, { status: 204 }),
          )
        }
        return Promise.resolve(
          url.endsWith('/api/v1/trips/trip-123')
            ? jsonResponse(savedTripResponse('trip-123', ['pantheon']))
            : successfulResponseFor(input),
        )
      }),
    )

    renderResults('/results?tripId=trip-123')
    const deleteButton = { name: 'Delete saved trip' }
    await user.click(await screen.findByRole('button', deleteButton))
    await user.click(screen.getByRole('button', { name: 'Keep trip' }))
    expect(deletes).toEqual([])

    await user.click(screen.getByRole('button', deleteButton))
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The trip could not be deleted.',
    )

    failing = false
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }))
    expect(
      await screen.findByText('Trip deleted. Its link no longer works.'),
    ).toBeInTheDocument()
    expect(deletes).toEqual([
      '/api/v1/trips/trip-123',
      '/api/v1/trips/trip-123',
    ])
    expect(
      await screen.findByRole('button', { name: 'Save trip' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Delete saved trip' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Trip deleted. Its link no longer works.'),
    ).toBeInTheDocument()
    expect(screen.getByText('2026-09-10')).toBeInTheDocument()
  })

  it('uses the stored dates when an old trip link has different ones', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          String(input).endsWith('/api/v1/trips/trip-123')
            ? jsonResponse(savedTripResponse('trip-123', ['pantheon']))
            : successfulResponseFor(input),
        ),
      ),
    )

    renderResults(
      '/results?city=rome&stayStartDate=2026-08-20&stayEndDate=2026-08-22&tripId=trip-123',
    )
    expect(await screen.findByText('2026-09-10')).toBeInTheDocument()
    expect(screen.queryByText('2026-08-20')).not.toBeInTheDocument()
  })

  it('saves selected attractions through the Trip API', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/v1/trips')) {
        return Promise.resolve(
          jsonResponse(
            savedTripResponse('trip-456', ['pantheon'], {
              dateMode: 'FLEXIBLE',
              travelMonth: '2026-09',
              tripLengthDays: 3,
              lengthFlexDays: 1,
            }),
          ),
        )
      }
      if (url.endsWith('/api/v1/trips/trip-456')) {
        return Promise.resolve(
          jsonResponse(
            savedTripResponse('trip-456', ['pantheon'], {
              dateMode: 'FLEXIBLE',
              travelMonth: '2026-09',
              tripLengthDays: 3,
              lengthFlexDays: 1,
            }),
          ),
        )
      }
      return Promise.resolve(successfulResponseFor(input))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderResults(
      `${resultsRoute}&dateMode=flexible&travelMonth=2026-09&tripLengthDays=3&lengthFlexDays=1`,
    )

    expect(
      await screen.findByText(
        'Around 3 days in September 2026, trip length flexible by ±1 day',
      ),
    ).toBeInTheDocument()

    const pantheonHeading = await screen.findByRole('heading', {
      name: 'Pantheon',
    })
    const pantheonCard = pantheonHeading.closest('article')
    expect(pantheonCard).not.toBeNull()

    await user.click(
      within(pantheonCard as HTMLElement).getByRole('button', {
        name: 'Save Pantheon',
      }),
    )

    expect(
      within(pantheonCard as HTMLElement).getByRole('button', {
        name: 'Remove Pantheon',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 selected for this trip')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save trip' }))
    expect(
      await screen.findByText('Trip saved with 1 attraction.'),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/trips',
      expect.objectContaining({
        body: JSON.stringify({
          city: 'rome',
          dateMode: 'FLEXIBLE',
          stayStartDate: '2026-09-10',
          stayEndDate: '2026-09-12',
          travelMonth: '2026-09',
          tripLengthDays: 3,
          lengthFlexDays: 1,
          attractionIds: ['pantheon'],
        }),
        method: 'POST',
      }),
    )
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) =>
          String(input).endsWith('/api/v1/trips/trip-456'),
        ),
      ).toBe(true)
    })
  })

  it('keeps the card grid stable and opens evidence in a separate dialog', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(successfulResponseFor(input)),
    )
    vi.stubGlobal('fetch', fetchMock)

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
      screen.getAllByRole('button', { name: /View details for/ }),
    ).toHaveLength(10)
    expect(
      screen.getByRole('region', { name: 'Rome attraction results' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('10 attractions in booking order'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Book first')).toHaveLength(3)
    expect(screen.getAllByText('Book soon')).toHaveLength(2)
    expect(screen.getAllByText('Can wait')).toHaveLength(3)
    expect(screen.getAllByText('Ticket required')).toHaveLength(2)
    expect(screen.queryByText('Check official source')).not.toBeInTheDocument()
    expect(
      screen
        .getAllByRole('article')
        .map((card) => within(card).getByRole('heading').textContent),
    ).toEqual([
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
    expect(screen.queryByText('Verified Rome mapping')).not.toBeInTheDocument()
    expect(screen.queryByText('Official rules')).not.toBeInTheDocument()
    expect(screen.queryByText('Environment')).not.toBeInTheDocument()

    const pantheonButton = screen.getByRole('button', {
      name: 'View details for Pantheon',
    })
    expect(
      pantheonButton.closest('article')?.querySelector('details'),
    ).toBeNull()
    await user.click(pantheonButton)

    const pantheonDialog = await screen.findByRole('dialog', {
      name: 'Pantheon',
    })
    expect(
      within(pantheonDialog).getByRole('heading', {
        name: 'Booking target',
      }),
    ).toBeInTheDocument()
    expect(
      within(pantheonDialog).getByText('Book by 3 Sept 2026'),
    ).toBeInTheDocument()
    expect(
      within(pantheonDialog).queryByText('What to do'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).queryByText('When to act'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).queryByText('Official confidence'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).getByRole('link', {
        name: 'Open official booking',
      }),
    ).toHaveAttribute('href', 'https://booking.example/pantheon')
    expect(
      within(pantheonDialog).queryByRole('heading', {
        name: 'Useful at a glance',
      }),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).queryByText('3 verified locations'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).queryByText('See each location below'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).getByRole('heading', {
        name: 'Third-party booking options',
      }),
    ).toBeInTheDocument()

    const supportingEvidence = within(pantheonDialog)
      .getByText('Supporting evidence')
      .closest('details')
    expect(supportingEvidence).not.toHaveAttribute('open')

    await user.click(within(pantheonDialog).getByText('Supporting evidence'))
    expect(supportingEvidence).toHaveAttribute('open')
    expect(
      within(pantheonDialog).getByRole('link', {
        name: 'Open official source',
      }),
    ).toHaveAttribute('href', 'https://official.example/pantheon')

    expect(
      within(pantheonDialog).getAllByText(
        'Piazza della Rotonda, 00186 Roma RM, Italy',
      ),
    ).toHaveLength(1)
    expect(within(pantheonDialog).getByText('Google Maps')).toHaveAttribute(
      'translate',
      'no',
    )
    expect(
      within(pantheonDialog).queryByText('Operational in Google Places'),
    ).not.toBeInTheDocument()
    expect(
      within(pantheonDialog).getByRole('link', {
        name: 'Open Pantheon in Google Maps',
      }),
    ).toHaveAttribute('href', 'https://maps.google.com/?cid=example')

    expect(
      within(pantheonDialog).getByText('Published schedule found'),
    ).toBeInTheDocument()
    expect(within(pantheonDialog).getAllByText(/From\s+€17\.00/)).toHaveLength(
      1,
    )
    expect(
      within(pantheonDialog).getByText(
        /Sandbox evidence, not live availability\./,
      ),
    ).toBeInTheDocument()
    expect(within(pantheonDialog).getByText('viator')).toBeInTheDocument()
    expect(within(pantheonDialog).getByText('SANDBOX')).toBeInTheDocument()

    await user.click(
      within(pantheonDialog).getByRole('button', {
        name: 'Close details for Pantheon',
      }),
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'View details for Colosseum, Roman Forum and Palatine Hill',
      }),
    )
    const colosseumDialog = await screen.findByRole('dialog', {
      name: 'Colosseum, Roman Forum and Palatine Hill',
    })
    await user.click(within(colosseumDialog).getByText('Supporting evidence'))
    expect(
      within(colosseumDialog).getByText(
        'This attraction group contains 3 separately verified locations.',
      ),
    ).toBeInTheDocument()
    expect(within(colosseumDialog).getByText('Guided tour')).toBeInTheDocument()
    await user.click(
      within(colosseumDialog).getByRole('button', {
        name: 'Close details for Colosseum, Roman Forum and Palatine Hill',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'View details for Vatican Museums and Sistine Chapel',
      }),
    )
    const vaticanDialog = await screen.findByRole('dialog', {
      name: 'Vatican Museums and Sistine Chapel',
    })
    await user.click(within(vaticanDialog).getByText('Supporting evidence'))
    expect(
      within(vaticanDialog).getByText(
        'This attraction group contains 2 separately verified locations.',
      ),
    ).toBeInTheDocument()
    expect(
      within(vaticanDialog).getByText('Affiliate ticket product'),
    ).toBeInTheDocument()
    expect(
      within(vaticanDialog).getByText('Published schedule found'),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/rome/places', {
      headers: { Accept: 'application/json' },
      signal: expect.any(AbortSignal),
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/rome/booking-priorities?stayStartDate=2026-09-10&stayEndDate=2026-09-12',
      {
        headers: { Accept: 'application/json' },
        signal: expect.any(AbortSignal),
      },
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/rome/attractions?stayStartDate=2026-09-10&stayEndDate=2026-09-12',
      {
        headers: { Accept: 'application/json' },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('lists all attractions at once and keeps their order when priorities arrive', async () => {
    const user = userEvent.setup()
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
    const cardNames = () =>
      screen
        .getAllByRole('article')
        .map((card) => within(card).getByRole('heading').textContent)

    renderResults()

    // No waiting here: the list must be part of the first render.
    const namesBefore = cardNames()
    expect(namesBefore).toHaveLength(10)
    expect(screen.getByText('10 Rome attractions')).toBeInTheDocument()
    expect(
      screen.getByText('Loading your booking order...'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Checking priority')).toHaveLength(10)
    expect(screen.queryByText('Priority unavailable')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save Pantheon' }))
    expect(screen.getByRole('button', { name: 'Save trip' })).toBeDisabled()

    deliverPriorities()
    expect(
      await screen.findByText('10 attractions in booking order'),
    ).toBeInTheDocument()
    expect(cardNames()).toEqual(namesBefore)
    expect(
      screen.queryByText('Loading your booking order...'),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Remove Pantheon' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Save trip' })).toBeEnabled()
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
    expect(
      await screen.findByText(
        '10 attractions in booking order',
        {},
        { timeout: 3_000 },
      ),
    ).toBeInTheDocument()
    expect(requests).toBe(2)
  })

  it('renders the booking order while a non-critical location request is pending', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).endsWith('/places')) {
          return new Promise<Response>(() => undefined)
        }

        return Promise.resolve(successfulResponseFor(input))
      }),
    )

    renderResults()

    expect(
      await screen.findByRole('heading', { name: 'Pantheon' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('10 attractions in booking order'),
    ).toBeInTheDocument()
  })

  it('turns low-urgency official rules into practical same-day guidance', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )

    renderResults()

    const stPetersCard = (
      await screen.findByRole('heading', {
        name: "St. Peter's Basilica",
      })
    ).closest('article')
    const caracallaCard = screen
      .getByRole('heading', { name: 'Baths of Caracalla' })
      .closest('article')
    const treviCard = screen
      .getByRole('heading', { name: 'Trevi Fountain' })
      .closest('article')

    expect(stPetersCard).not.toBeNull()
    expect(caracallaCard).not.toBeNull()
    expect(treviCard).not.toBeNull()
    expect(
      await within(stPetersCard as HTMLElement).findByText('Walk in'),
    ).toBeInTheDocument()
    expect(
      within(caracallaCard as HTMLElement).getByText('Walk in'),
    ).toBeInTheDocument()
    expect(
      within(treviCard as HTMLElement).getByText('Walk in'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('No advance booking deadline'),
    ).not.toBeInTheDocument()
  })

  it('keeps the ten-attraction MVP complete and expands future catalogues in batches', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(responseWithAdditionalAttractions(input)),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderResults()

    expect(
      await screen.findByRole('heading', { name: 'Pantheon' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Show more attractions' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: /View details for/ }),
    ).toHaveLength(10)
    expect(screen.getByText('Showing 10 of 12 attractions')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Show more attractions' }),
    )

    expect(
      screen.getAllByRole('button', { name: /View details for/ }),
    ).toHaveLength(12)
    expect(
      screen.queryByRole('button', { name: 'Show more attractions' }),
    ).not.toBeInTheDocument()
  })

  it('lets the user focus a verified attraction on the map', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )

    renderResults()

    const borgheseHeading = await screen.findByRole('heading', {
      name: 'Borghese Gallery',
    })
    const borgheseCard = borgheseHeading.closest('article')
    expect(borgheseCard).not.toBeNull()
    expect(
      screen.queryByRole('button', { name: /Show(?:n)? on map/ }),
    ).not.toBeInTheDocument()
    await user.click(borgheseCard as HTMLElement)

    expect(screen.getByLabelText('Selected map location')).toHaveTextContent(
      'Galleria Borghese',
    )
    expect(borgheseCard).toHaveAttribute('aria-current', 'true')
  })

  it('lets every booking card focus its verified map reference when live places fail', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/booking-priorities?')) {
          return Promise.resolve(jsonResponse(priorityResponse))
        }
        if (url.endsWith('/places')) {
          return Promise.resolve(jsonResponse({}, 503))
        }
        return Promise.resolve(jsonResponse(ticketResponse))
      }),
    )

    renderResults()

    await screen.findByRole('heading', { name: 'Pantheon' })
    expect(
      screen.queryByText('Location evidence is temporarily unavailable.'),
    ).not.toBeInTheDocument()

    for (const bookingPriority of priorityResponse.priorities) {
      const card = screen.getByLabelText(
        `Focus ${bookingPriority.attractionName} on map`,
      )
      await user.click(card)
      expect(card).toHaveAttribute('aria-current', 'true')
      expect(screen.getByLabelText('Selected map location')).toBeInTheDocument()
    }
  })

  it('keeps ticket provider failures out of the result summary', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/booking-priorities?')) {
          return Promise.resolve(jsonResponse(priorityResponse))
        }
        if (url.endsWith('/places')) {
          return Promise.resolve(jsonResponse(placeResponse))
        }
        return Promise.resolve(jsonResponse({}, 503))
      }),
    )

    renderResults()

    await screen.findByRole('heading', { name: 'Pantheon' })
    expect(
      screen.queryByText(
        'Third-party ticket evidence is temporarily unavailable.',
      ),
    ).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    await user.click(within(dialog).getByText('Supporting evidence'))
    expect(
      within(dialog).getAllByText('Piazza della Rotonda, 00186 Roma RM, Italy'),
    ).toHaveLength(1)
    expect(
      within(dialog).getByText(
        'We do not show a verified third-party option for this attraction. Please use the official website.',
      ),
    ).toBeInTheDocument()
  })

  it('keeps ticket evidence and verified map references when the location provider fails', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/booking-priorities?')) {
          return Promise.resolve(jsonResponse(priorityResponse))
        }
        if (url.endsWith('/places')) {
          return Promise.resolve(jsonResponse({}, 503))
        }
        return Promise.resolve(jsonResponse(ticketResponse))
      }),
    )

    renderResults()

    await screen.findByRole('heading', { name: 'Pantheon' })
    expect(
      screen.queryByText('Location evidence is temporarily unavailable.'),
    ).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    expect(
      within(dialog).getByText('Published schedule found'),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByText('Supporting evidence'))
    // The stored fallback is not Google data, so it has no address or
    // Google Maps attribution.
    expect(
      within(dialog).getByText(/Map position from Wikidata/),
    ).toBeInTheDocument()
    expect(within(dialog).queryByText('Address')).not.toBeInTheDocument()
    expect(within(dialog).queryByText('Google Maps')).not.toBeInTheDocument()
  })

  it('does not infer booking priority from third-party ticket data', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/booking-priorities?')) {
          return Promise.resolve(jsonResponse({}, 400))
        }
        if (url.endsWith('/places')) {
          return Promise.resolve(jsonResponse(placeResponse))
        }
        return Promise.resolve(jsonResponse(ticketResponse))
      }),
    )

    renderResults()

    expect(
      await screen.findByText('Booking priority is temporarily unavailable.'),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    expect(
      within(dialog).getByText(
        'Booking priority is temporarily unavailable. No urgency is inferred from third-party ticket data.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Book first')).not.toBeInTheDocument()
  })

  it('keeps the verified Rome catalogue and map area when every API fails', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 503))),
    )

    renderResults()

    await act(() => vi.advanceTimersByTimeAsync(6_000))
    expect(screen.getByText(/The server may be waking up/)).toBeInTheDocument()
    expect(
      screen.queryByText('Booking priority is temporarily unavailable.'),
    ).not.toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(120_000))
    expect(
      screen.getByText('Booking priority is temporarily unavailable.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/The server may be waking up/),
    ).not.toBeInTheDocument()
    expect(screen.getAllByText('Priority unavailable')).toHaveLength(10)
    expect(
      screen.getByRole('button', { name: 'Retry booking priority' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: /View details for/ }),
    ).toHaveLength(10)
    expect(
      screen.getByLabelText('Map showing verified Rome attraction locations'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('No attraction evidence was returned.'),
    ).not.toBeInTheDocument()
  })

  it('shows the API introduction and cycles distinct photos with matching credits for every attraction', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )
    renderResults()

    for (const attraction of priorityResponse.priorities) {
      await user.click(
        await screen.findByRole('button', {
          name: `View details for ${attraction.attractionName}`,
        }),
      )
      const dialog = await screen.findByRole('dialog', {
        name: attraction.attractionName,
      })
      expect(
        within(dialog).getByText(attraction.officialEvidence.details.overview),
      ).toBeVisible()
      const mainPhoto = dialog.querySelector('.result-photo-main img')!
      const firstSrc = mainPhoto.getAttribute('src')
      const firstCredit = dialog.querySelector(
        '.result-photo-credit',
      )!.textContent
      expect(within(dialog).getByText('1 / 2')).toBeVisible()
      await user.click(
        within(dialog).getByRole('button', { name: 'Show next photo' }),
      )
      expect(mainPhoto.getAttribute('src')).not.toBe(firstSrc)
      expect(within(dialog).getByText('2 / 2')).toBeVisible()
      expect(
        dialog.querySelector('.result-photo-credit')!.textContent,
      ).not.toBe(firstCredit)
      await user.click(
        within(dialog).getByRole('button', { name: 'Show next photo' }),
      )
      expect(mainPhoto).toHaveAttribute('src', firstSrc)
      await user.click(
        within(dialog).getByRole('button', { name: 'Show previous photo' }),
      )
      expect(within(dialog).getByText('2 / 2')).toBeVisible()
      await user.click(
        within(dialog).getByRole('button', { name: 'Show photo 1' }),
      )
      expect(mainPhoto).toHaveAttribute('src', firstSrc)
      await user.click(
        within(dialog).getByRole('button', {
          name: `Close details for ${attraction.attractionName}`,
        }),
      )
    }
  })

  it('keeps introductions and galleries available when all backend requests fail', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 503))),
    )
    renderResults()
    await user.click(
      await screen.findByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    expect(
      within(dialog).getByText('A preserved ancient Roman monument.'),
    ).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', { name: 'Show next photo' }),
    )
    expect(within(dialog).getByText('2 / 2')).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', {
        name: 'Close details for Pantheon',
      }),
    )
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    expect(
      within(await screen.findByRole('dialog', { name: 'Pantheon' })).getByText(
        '1 / 2',
      ),
    ).toBeVisible()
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
    await user.click(
      await screen.findByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    expect(
      within(dialog).getByText('A preserved ancient Roman monument.'),
    ).toBeVisible()
    expect(
      within(dialog).getByRole('link', { name: /Open official booking/ }),
    ).toBeVisible()
  })

  it('shows standard future release dates and booking targets in cards and details', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )
    renderResults(
      '/results?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25&dateMode=flexible&travelMonth=2027-06&tripLengthDays=5&lengthFlexDays=1',
    )
    expect(await screen.findByText('Sales from 21 May 2027')).toBeVisible()
    expect(screen.getByText('Book by 21 Apr 2027')).toBeVisible()
    expect(screen.getAllByText('Book by 13 Jun 2027')).toHaveLength(2)
    expect(screen.queryByText('Book today')).not.toBeInTheDocument()
    expect(screen.queryByText('Check today')).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Pantheon' })
    expect(within(dialog).getByText('Book by 13 Jun 2027')).toBeVisible()
    expect(
      within(dialog).getByText(
        /Based on a first possible visit on 20 Jun 2027/,
      ),
    ).toBeVisible()
    cleanup()
    renderResults(
      '/results?city=rome&stayStartDate=2027-07-20&stayEndDate=2027-07-25',
    )
    expect(await screen.findByText('Sales from 20 Jun 2027')).toBeVisible()
    expect(screen.getByText('Book by 21 May 2027')).toBeVisible()
    expect(screen.getAllByText('Book by 13 Jul 2027')).toHaveLength(2)
  })

  it.each([
    ['MODEL', 'Written by AI from our checked official facts.'],
    ['TEMPLATE_FALLBACK', 'Generated from our booking rules, without AI.'],
  ] as const)(
    'labels where the explanation came from: %s',
    async (mode, label) => {
      const user = userEvent.setup()
      stubWithExplanation(mode)
      renderResults()

      const explanation = await screen.findByRole('region', {
        name: 'Why this order',
      })
      expect(explanation).toHaveTextContent('Start with the Vatican Museums.')
      expect(explanation).toHaveTextContent(label)
      await user.click(within(explanation).getByText('See the facts behind it'))
      expect(
        within(explanation)
          .getAllByRole('listitem')
          .map((item) => within(item).getByText(/:$/).textContent),
      ).toEqual(
        screen
          .getAllByRole('article')
          .map((card) => `${within(card).getByRole('heading').textContent}:`),
      )
    },
  )

  it('hides an explanation that describes a different order', async () => {
    stubWithExplanation('MODEL', [...bookingOrderNames].reverse())
    renderResults()

    await screen.findByText('10 attractions in booking order')
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(([input]) =>
            String(input).includes('/booking-explanation?'),
          ),
      ).toBe(true),
    )
    expect(screen.queryByText('Why this order')).not.toBeInTheDocument()
  })

  it('keeps the booking order when the explanation fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          String(input).includes('/booking-explanation?')
            ? jsonResponse({}, 503)
            : successfulResponseFor(input),
        ),
      ),
    )
    renderResults()

    expect(
      await screen.findByText('10 attractions in booking order'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Why this order')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows closing days within the stay and flags an old official check', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(successfulResponseFor(input)),
      ),
    )

    renderResults()
    await screen.findByText('10 attractions in booking order')
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    const openingDays = await screen.findByRole('region', {
      name: 'Opening days',
    })
    expect(openingDays).toHaveTextContent(
      'Closed during your stay: 11 Sept 2026',
    )
    expect(
      within(openingDays).getByRole('link', { name: /checked 21 Aug 2026/ }),
    ).toHaveAttribute('href', 'https://official.example/pantheon/hours')
    expect(screen.queryByText(/more than 90 days ago/)).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Close details for Pantheon' }),
    )
    vi.setSystemTime(new Date('2026-11-20T10:00:00Z'))
    await user.click(
      screen.getByRole('button', { name: 'View details for Pantheon' }),
    )
    expect(await screen.findByText(/more than 90 days ago/)).toBeInTheDocument()
  })

  it('does not request evidence without a complete Rome query', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    renderResults('/results')

    expect(
      screen.getByRole('heading', { name: 'Choose your stay first.' }),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

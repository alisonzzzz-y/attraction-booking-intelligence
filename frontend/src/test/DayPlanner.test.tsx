import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DayPlanner } from '../features/itinerary/DayPlanner'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const rulesDraft = {
  source: 'RULES',
  chatStatus: 'NOT_REQUESTED',
  chatAvailable: true,
  unsupportedRequest: 'NONE',
  days: [
    {
      date: '2027-06-21',
      stops: [
        { attractionId: 'pantheon', area: 'Historic centre' },
        { attractionId: 'trevi-fountain', area: 'Historic centre' },
      ],
    },
  ],
  leftOut: [{ attractionId: 'domus-aurea', reason: 'CLOSED_DURING_STAY' }],
}

const modelDraft = {
  ...rulesDraft,
  source: 'MODEL',
  chatStatus: 'ANSWERED',
  unsupportedRequest: 'PRICE_OR_AVAILABILITY',
  days: [
    {
      date: '2027-06-22',
      stops: [{ attractionId: 'pantheon', area: 'Historic centre' }],
    },
  ],
  leftOut: [],
}

function setUp(responses: { body?: object; status?: number }[]) {
  const requests: { messages: string[]; currentDays: object[] }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      // The planner first checks that the server is awake.
      if (!init?.body) return Promise.resolve(new Response('{}'))
      requests.push(JSON.parse(init.body as string))
      const { body = {}, status = 200 } = responses.shift()!
      return Promise.resolve(
        new Response(JSON.stringify(body), {
          headers: { 'Content-Type': 'application/json' },
          status,
        }),
      )
    }),
  )
  const onUse = vi.fn()
  const planner = (datesAreFixed = true) => (
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <DayPlanner
          attractionName={(id) => `Name of ${id}`}
          datesAreFixed={datesAreFixed}
          detailTo={(id) => `/results/${id}`}
          onUse={onUse}
          priorities={[]}
          selectedAttractionIds={['pantheon']}
          stayEndDate="2027-06-22"
          stayStartDate="2027-06-21"
        />
      </QueryClientProvider>
    </MemoryRouter>
  )
  return { onUse, planner, requests, user: userEvent.setup() }
}

describe('DayPlanner', () => {
  it('changes the selection only after the traveller confirms', async () => {
    const { onUse, planner, user } = setUp([
      { body: { ...rulesDraft, chatAvailable: false } },
    ])
    render(planner())

    await user.click(screen.getByRole('button', { name: 'Draft a day plan' }))
    expect(await screen.findByText('Monday 21 June')).toBeInTheDocument()
    expect(
      screen.getByText('Arranged by our rules, without AI.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/domus-aurea \(closed on every day of your stay\)/),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Ask for changes')).not.toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: 'Name of pantheon' }),
    ).toHaveAttribute('href', '/results/pantheon')
    expect(onUse).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('button', { name: 'Use these attractions' }),
    )
    expect(onUse).toHaveBeenCalledWith(['pantheon', 'trevi-fountain'])
  })

  it('sends a message with the current plan and answers with fixed text', async () => {
    const { planner, requests, user } = setUp([
      { body: rulesDraft },
      { body: modelDraft },
    ])
    render(planner())
    await user.click(screen.getByRole('button', { name: 'Draft a day plan' }))
    await user.type(
      await screen.findByLabelText('Ask for changes'),
      'Keep Monday free. What does it cost?',
    )
    expect(
      screen.getByText(/Do not include personal information/),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(
      await screen.findByText(
        'Arranged by AI, then checked against published closing days.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/cannot tell you prices/)).toBeInTheDocument()
    expect(screen.queryByText('Monday 21 June')).not.toBeInTheDocument()
    expect(requests[1]).toMatchObject({
      messages: ['Keep Monday free. What does it cost?'],
      currentDays: [
        { date: '2027-06-21', attractionIds: ['pantheon', 'trevi-fountain'] },
      ],
    })
  })

  it('keeps the current draft and message when the AI planner fails', async () => {
    const { planner, user } = setUp([
      { body: rulesDraft },
      { body: { ...modelDraft, source: 'RULES', chatStatus: 'UNAVAILABLE' } },
    ])
    render(planner())
    await user.click(screen.getByRole('button', { name: 'Draft a day plan' }))
    await user.type(await screen.findByLabelText('Ask for changes'), 'Slower')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The draft above has not changed.',
    )
    expect(screen.getByText('Monday 21 June')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Walking route in Google Maps' }),
    ).toHaveAttribute('href', expect.stringContaining('travelmode=walking'))
    expect(screen.getByLabelText('Ask for changes')).toHaveValue('Slower')
  })

  it('says that the trip is unchanged when the server fails', async () => {
    const { onUse, planner, user } = setUp([{ status: 503 }])
    render(planner())
    await user.click(screen.getByRole('button', { name: 'Draft a day plan' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your trip has not changed.',
    )
    expect(onUse).not.toHaveBeenCalled()
  })

  it('stops the conversation after six messages', async () => {
    const { planner, requests, user } = setUp([
      { body: rulesDraft },
      ...Array.from({ length: 6 }, () => ({ body: modelDraft })),
    ])
    render(planner())
    await user.click(screen.getByRole('button', { name: 'Draft a day plan' }))
    for (let count = 1; count <= 6; count += 1) {
      await user.type(await screen.findByLabelText('Ask for changes'), 'More')
      await user.click(screen.getByRole('button', { name: 'Send' }))
      await vi.waitFor(() => expect(requests).toHaveLength(count + 1))
      await screen.findByRole('button', { name: 'Start a new draft' })
    }

    expect(
      await screen.findByText(/You have reached the limit for this draft/),
    ).toBeInTheDocument()
    expect(requests.at(-1)!.messages).toHaveLength(6)
  })

  it('asks for exact dates when the trip is flexible', () => {
    const { planner } = setUp([])
    render(planner(false))

    const section = screen.getByRole('region', { name: 'Which days work' })
    expect(section).toHaveTextContent('Choose exact dates')
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
  })
})

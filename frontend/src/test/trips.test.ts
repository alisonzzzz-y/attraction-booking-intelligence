import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTrip, deleteTrip, fetchTrip } from '../shared/api/trips'

const savedTrip = {
  id: 'trip-1',
  city: 'Rome',
  stayStartDate: '2027-06-20',
  stayEndDate: '2027-06-25',
  dateMode: 'EXACT',
  attractionIds: ['pantheon'],
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('fetchTrip', () => {
  it('waits through a cold start of about ninety seconds', async () => {
    const startedAt = performance.now()
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        performance.now() - startedAt < 90_000
          ? new Promise<Response>(() => undefined)
          : Promise.resolve(json(savedTrip)),
      ),
    )

    const request = fetchTrip('trip-1')
    await vi.advanceTimersByTimeAsync(110_000)
    await expect(request).resolves.toMatchObject({ id: 'trip-1' })
  })

  it('stops within two minutes when the service never recovers', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({}, 503)))
    vi.stubGlobal('fetch', fetchMock)

    const outcome = expect(fetchTrip('trip-1')).rejects.toMatchObject({
      failure: 'temporary',
    })
    await vi.advanceTimersByTimeAsync(120_000)
    await outcome
    const calls = fetchMock.mock.calls.length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(calls)
  })

  it.each([
    [404, 'not-found'],
    [400, 'other'],
  ])('does not retry a %s response', async (status, failure) => {
    const fetchMock = vi.fn(() => Promise.resolve(json({}, status)))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchTrip('trip-1')).rejects.toMatchObject({ failure })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('stops retrying once the page no longer needs the trip', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({}, 503)))
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()

    const outcome = expect(
      fetchTrip('trip-1', controller.signal),
    ).rejects.toBeInstanceOf(Error)
    await vi.advanceTimersByTimeAsync(500)
    controller.abort()
    await vi.advanceTimersByTimeAsync(60_000)
    await outcome
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

const tripPlan = {
  city: 'rome' as const,
  dateMode: 'exact' as const,
  stayStartDate: '2027-06-20',
  stayEndDate: '2027-06-25',
}

function requestLog(answer: (method: string) => Promise<Response>) {
  const methods: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((_input: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      methods.push(method)
      return answer(method)
    }),
  )
  return methods
}

describe('writing a trip', () => {
  it('sends the save once, so one click cannot create two trips', async () => {
    const methods = requestLog((method) =>
      Promise.resolve(json({}, method === 'POST' ? 503 : 200)),
    )

    await expect(createTrip(tripPlan, ['pantheon'])).rejects.toMatchObject({
      failure: 'temporary',
    })
    expect(methods).toEqual(['GET', 'POST'])
  })

  it('waits for a sleeping backend before it saves', async () => {
    const startedAt = performance.now()
    const methods = requestLog((method) =>
      performance.now() - startedAt < 90_000
        ? new Promise<Response>(() => undefined)
        : Promise.resolve(json(method === 'POST' ? savedTrip : {})),
    )

    const request = createTrip(tripPlan, ['pantheon'])
    await vi.advanceTimersByTimeAsync(80_000)
    expect(methods).not.toContain('POST')
    await vi.advanceTimersByTimeAsync(30_000)
    await expect(request).resolves.toMatchObject({ id: 'trip-1' })
    expect(methods.filter((method) => method === 'POST')).toHaveLength(1)
  })

  it('waits for a sleeping backend before it deletes', async () => {
    let reads = 0
    const methods = requestLog((method) => {
      if (method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      reads += 1
      return Promise.resolve(json({}, [503, 429][reads - 1] ?? 200))
    })

    const request = deleteTrip('trip-1')
    await vi.advanceTimersByTimeAsync(4_000)
    await request
    expect(methods).toEqual(['GET', 'GET', 'GET', 'DELETE'])
  })

  it('explains the hourly limit on new trips', async () => {
    requestLog((method) =>
      Promise.resolve(json({}, method === 'POST' ? 429 : 200)),
    )

    await expect(createTrip(tripPlan, ['pantheon'])).rejects.toThrow(
      'Many trips were saved in the last hour.',
    )
  })
})

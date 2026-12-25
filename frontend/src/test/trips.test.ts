import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTrip, fetchTrip } from '../shared/api/trips'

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

describe('createTrip', () => {
  it('never retries, so one click cannot create two trips', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({}, 503)))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      createTrip(
        {
          city: 'rome',
          dateMode: 'exact',
          stayStartDate: '2027-06-20',
          stayEndDate: '2027-06-25',
        },
        ['pantheon'],
      ),
    ).rejects.toMatchObject({ failure: 'temporary' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

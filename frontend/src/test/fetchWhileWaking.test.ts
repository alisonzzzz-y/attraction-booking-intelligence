import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchWhileWaking } from '../shared/api/fetchWhileWaking'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function stubStatus(status: number) {
  const fetchMock = vi.fn(() => Promise.resolve(new Response('{}', { status })))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('fetchWhileWaking', () => {
  it('waits through a cold start of about ninety-five seconds', async () => {
    const startedAt = performance.now()
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        performance.now() - startedAt < 95_000
          ? new Promise<Response>(() => undefined)
          : Promise.resolve(new Response('{}')),
      ),
    )

    const request = fetchWhileWaking('/x', { retryServerErrors: true })
    await vi.advanceTimersByTimeAsync(119_000)
    expect((await request).status).toBe(200)
  })

  it('returns the last server error within two minutes', async () => {
    const fetchMock = stubStatus(503)
    const request = fetchWhileWaking('/x', { retryServerErrors: true })
    await vi.advanceTimersByTimeAsync(120_000)
    expect((await request).status).toBe(503)
    expect(fetchMock.mock.calls.length).toBeGreaterThan(5)
  })

  it.each([true, false])(
    'retries a 429 from the waking host (retryServerErrors: %s)',
    async (retryServerErrors) => {
      let calls = 0
      vi.stubGlobal(
        'fetch',
        vi.fn(() => {
          calls += 1
          return Promise.resolve(
            new Response('{}', { status: calls < 3 ? 429 : 200 }),
          )
        }),
      )

      const request = fetchWhileWaking('/x', { retryServerErrors })
      await vi.advanceTimersByTimeAsync(3_000)
      expect((await request).status).toBe(200)
      expect(calls).toBe(3)
    },
  )

  it('stops retrying a lasting 429 within two minutes', async () => {
    stubStatus(429)
    const request = fetchWhileWaking('/x', { retryServerErrors: true })
    await vi.advanceTimersByTimeAsync(120_000)
    expect((await request).status).toBe(429)
  })

  it('does not retry client errors', async () => {
    const fetchMock = stubStatus(400)
    await fetchWhileWaking('/x', { retryServerErrors: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not wait on a switched-off provider that answers 503', async () => {
    const fetchMock = stubStatus(503)
    await fetchWhileWaking('/x', { retryServerErrors: false })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

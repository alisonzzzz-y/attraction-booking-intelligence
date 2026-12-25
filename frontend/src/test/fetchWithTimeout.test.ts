import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiRequestTimeoutError,
  fetchWithTimeout,
} from '../shared/api/fetchWithTimeout'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('fetchWithTimeout', () => {
  it('rejects instead of leaving the page loading when a request never settles', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => undefined)),
    )

    const request = fetchWithTimeout('/slow-request', {}, 50)
    const timeoutExpectation = expect(request).rejects.toBeInstanceOf(
      ApiRequestTimeoutError,
    )
    await vi.advanceTimersByTimeAsync(50)

    await timeoutExpectation
  })

  it('also times out when the body stalls after the headers arrive', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(new ReadableStream()))),
    )

    const timeoutExpectation = expect(
      fetchWithTimeout('/stalled-body', {}, 50),
    ).rejects.toBeInstanceOf(ApiRequestTimeoutError)
    await vi.advanceTimersByTimeAsync(50)

    await timeoutExpectation
  })

  it('accepts a 204 that arrives with an empty body, as Chromium sends it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
          body: new ReadableStream(),
          headers: new Headers(),
          status: 204,
          statusText: 'No Content',
        }),
      ),
    )

    const response = await fetchWithTimeout('/deleted', { method: 'DELETE' })
    expect(response.status).toBe(204)
  })

  it('normalises the browser AbortError raised by a timed-out fetch', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(
                new DOMException(
                  'signal is aborted without reason',
                  'AbortError',
                ),
              )
            })
          }),
      ),
    )

    const request = fetchWithTimeout('/aborted-request', {}, 50)
    const timeoutExpectation = expect(request).rejects.toBeInstanceOf(
      ApiRequestTimeoutError,
    )
    await vi.advanceTimersByTimeAsync(50)

    await timeoutExpectation
  })
})

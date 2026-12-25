const DEFAULT_REQUEST_TIMEOUT_MS = 12_000

export class ApiRequestTimeoutError extends Error {
  constructor() {
    super('The request took too long to complete.')
    this.name = 'ApiRequestTimeoutError'
  }
}

// Reads the whole body before returning, so a response that stalls after its
// headers also counts as a timeout.
async function fetchCompletely(input: RequestInfo | URL, init: RequestInit) {
  const response = await fetch(input, init)
  if (!response.body) return response

  // Chromium gives a 204 an empty body, which the Response constructor rejects.
  const body = await response.arrayBuffer()
  return new Response(body.byteLength > 0 ? body : null, {
    headers: response.headers,
    status: response.status,
    statusText: response.statusText,
  })
}

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
) {
  const controller = new AbortController()
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort()
      reject(new ApiRequestTimeoutError())
    }, timeoutMs)
  })

  try {
    return await Promise.race([
      fetchCompletely(input, { ...init, signal: controller.signal }),
      timeout,
    ])
  } catch (error) {
    if (
      controller.signal.aborted &&
      !(error instanceof ApiRequestTimeoutError)
    ) {
      throw new ApiRequestTimeoutError()
    }

    throw error
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
  }
}

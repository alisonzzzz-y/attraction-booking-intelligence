import { fetchWithTimeout } from './fetchWithTimeout'

// The hosted backend sleeps when idle and has taken about 95 s to start.
// Reads keep trying within one overall budget instead of failing on the first
// slow request. Never use this for requests that create data.
// 后端空闲后会休眠，读取请求在总时限内重试；创建数据的请求不得使用。
const TOTAL_BUDGET_MS = 120_000
const ATTEMPT_TIMEOUT_MS = 30_000
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000]

export async function fetchWhileWaking(
  input: string,
  {
    retryServerErrors,
    signal,
  }: {
    // Some endpoints answer 503 when a provider is switched off. Waiting does
    // not change that answer, so they retry only when no response arrives.
    retryServerErrors: boolean
    signal?: AbortSignal
  },
): Promise<Response> {
  const deadline = performance.now() + TOTAL_BUDGET_MS

  for (let attempt = 0; ; attempt += 1) {
    let response: Response | undefined
    let failure: unknown
    try {
      response = await fetchWithTimeout(
        input,
        { headers: { Accept: 'application/json' } },
        Math.min(ATTEMPT_TIMEOUT_MS, deadline - performance.now()),
      )
    } catch (error) {
      failure = error
    }

    // The host can answer 429 for a moment while it starts the backend. The
    // backend itself never limits reads, so waiting is always right here.
    const settled =
      response !== undefined &&
      response.status !== 429 &&
      !(retryServerErrors && response.status >= 500)
    const delayMs =
      RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]
    if (
      !settled &&
      !signal?.aborted &&
      performance.now() + delayMs < deadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
      if (!signal?.aborted) continue
    }

    if (response) return response
    throw failure
  }
}

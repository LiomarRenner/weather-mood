import { type WeatherService } from './weather-service'

// A failed request that says whether trying again can help (timeouts and 5xx can,
// a 4xx or a response that fails validation cannot)
export class WeatherRequestError extends Error {
  readonly retryable: boolean

  constructor(message: string, retryable: boolean, options?: ErrorOptions) {
    super(message, options)
    this.name = 'WeatherRequestError'
    this.retryable = retryable
  }
}

// Anything else (network failure, abort on timeout, unreadable body) is worth retrying
export function isRetryable(error: unknown): boolean {
  return error instanceof WeatherRequestError ? error.retryable : true
}

export type RetryOptions = {
  // Total tries, the first one included
  readonly attempts?: number
  // Wait before the second try; doubles on every further try
  readonly baseDelayMs?: number
  readonly wait?: (durationMs: number) => Promise<void>
}

const DEFAULT_ATTEMPTS = 3
const DEFAULT_BASE_DELAY_MS = 500
const BACKOFF_FACTOR = 2

function wait(durationMs: number): Promise<void> {
  return new Promise(function (resolve) {
    setTimeout(resolve, durationMs)
  })
}

// Delay after the failed try number `attempt` (0-based): base, 2 x base, 4 x base, ...
export function backoffDelay(attempt: number, baseDelayMs: number): number {
  return baseDelayMs * BACKOFF_FACTOR ** attempt
}

export async function retryWithBackoff<T>(task: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const attempts = options.attempts ?? DEFAULT_ATTEMPTS
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS
  const pause = options.wait ?? wait

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await task()
    } catch (error) {
      if (attempt + 1 >= attempts || !isRetryable(error)) throw error
      await pause(backoffDelay(attempt, baseDelayMs))
    }
  }
}

// Same contract, every request retried with exponential backoff
export function withRetry(service: WeatherService, options: RetryOptions = {}): WeatherService {
  return {
    getForecast(cityId) {
      return retryWithBackoff(function () {
        return service.getForecast(cityId)
      }, options)
    },
  }
}

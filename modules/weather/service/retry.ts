import { type WeatherService } from './weather-service'

type WeatherRequestErrorOptions = ErrorOptions & {
  // How long the server asked us to wait before trying again (Retry-After), in ms
  readonly retryAfterMs?: number | undefined
}

// A failed request that says whether trying again can help (timeouts and 5xx can,
// a 4xx or a response that fails validation cannot)
export class WeatherRequestError extends Error {
  readonly retryable: boolean
  readonly retryAfterMs: number | undefined

  constructor(message: string, retryable: boolean, options?: WeatherRequestErrorOptions) {
    super(message, options)
    this.name = 'WeatherRequestError'
    this.retryable = retryable
    this.retryAfterMs = options?.retryAfterMs
  }
}

// Anything else (network failure, abort on timeout, unreadable body) is worth retrying
export function isRetryable(error: unknown): boolean {
  return error instanceof WeatherRequestError ? error.retryable : true
}

function retryAfterOf(error: unknown): number | undefined {
  return error instanceof WeatherRequestError ? error.retryAfterMs : undefined
}

export type RetryOptions = {
  // Total tries, the first one included
  readonly attempts?: number
  // Upper bound of the wait before the second try; doubles on every further try
  readonly baseDelayMs?: number
  // Longest Retry-After worth waiting for; a longer one fails the load at once
  readonly maxRetryAfterMs?: number
  // Time budget for all tries of one load, waits included
  readonly totalTimeoutMs?: number
  readonly wait?: (durationMs: number) => Promise<void>
  // Injectable for deterministic tests
  readonly random?: () => number
  readonly now?: () => number
}

const DEFAULT_ATTEMPTS = 3
const DEFAULT_BASE_DELAY_MS = 500
const DEFAULT_MAX_RETRY_AFTER_MS = 10_000
const DEFAULT_TOTAL_TIMEOUT_MS = 20_000
const BACKOFF_FACTOR = 2

function wait(durationMs: number): Promise<void> {
  return new Promise(function (resolve) {
    setTimeout(resolve, durationMs)
  })
}

// Upper bound of the wait after the failed try number `attempt` (0-based): base, 2 x base, 4 x base, ...
export function backoffDelay(attempt: number, baseDelayMs: number): number {
  return baseDelayMs * BACKOFF_FACTOR ** attempt
}

export type DelayInput = {
  readonly attempt: number
  readonly baseDelayMs: number
  // A number in [0, 1), like Math.random()
  readonly random: number
  readonly retryAfterMs?: number | undefined
  readonly maxRetryAfterMs: number
}

// Wait before the next try, or undefined when the server asks for more than we will wait.
// "Full jitter": a random wait up to the backoff, so many clients do not retry in step.
// A Retry-After is a floor: we never come back sooner than the server asked.
export function nextDelay(input: DelayInput): number | undefined {
  const jittered = input.random * backoffDelay(input.attempt, input.baseDelayMs)
  if (input.retryAfterMs === undefined) return jittered
  if (input.retryAfterMs > input.maxRetryAfterMs) return undefined
  return Math.max(input.retryAfterMs, jittered)
}

const MS_PER_SECOND = 1000
const DELTA_SECONDS = /^\d+$/
// IMF-fixdate, the only date format servers may send: "Sun, 06 Nov 1994 08:49:37 GMT".
// Date.parse alone accepts far looser strings.
const IMF_FIXDATE = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/

// Retry-After is either a number of seconds or an IMF-fixdate (RFC 9110, section 10.2.3).
// Returns the wait in ms, never negative, or undefined when the header is missing or unreadable.
export function parseRetryAfter(header: string | null, nowMs: number): number | undefined {
  const value = header?.trim()
  if (!value) return undefined
  if (DELTA_SECONDS.test(value)) return Number(value) * MS_PER_SECOND
  const date = IMF_FIXDATE.test(value) ? Date.parse(value) : Number.NaN
  return Number.isNaN(date) ? undefined : Math.max(0, date - nowMs)
}

export type AttemptContext = {
  // Time left in the load's budget when this try starts
  readonly remainingMs: number
}

type ResolvedRetryOptions = Required<RetryOptions>

function resolveRetryOptions(options: RetryOptions): ResolvedRetryOptions {
  return {
    attempts: options.attempts ?? DEFAULT_ATTEMPTS,
    baseDelayMs: options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS,
    maxRetryAfterMs: options.maxRetryAfterMs ?? DEFAULT_MAX_RETRY_AFTER_MS,
    totalTimeoutMs: options.totalTimeoutMs ?? DEFAULT_TOTAL_TIMEOUT_MS,
    wait: options.wait ?? wait,
    random: options.random ?? Math.random,
    now: options.now ?? Date.now,
  }
}

// Retries a failed task with jittered exponential backoff. Rethrows the last error when the
// tries run out, the error cannot be retried, the server asks for too long a wait, or the
// next wait would end past the total budget (or did, because the timer fired late).
export async function retryWithBackoff<T>(
  task: (context: AttemptContext) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const settings = resolveRetryOptions(options)
  const deadline = settings.now() + settings.totalTimeoutMs

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await task({ remainingMs: deadline - settings.now() })
    } catch (error) {
      if (attempt + 1 >= settings.attempts || !isRetryable(error)) throw error
      const delay = nextDelay({
        attempt,
        baseDelayMs: settings.baseDelayMs,
        random: settings.random(),
        retryAfterMs: retryAfterOf(error),
        maxRetryAfterMs: settings.maxRetryAfterMs,
      })
      if (delay === undefined || settings.now() + delay >= deadline) throw error
      await settings.wait(delay)
      if (settings.now() >= deadline) throw error
    }
  }
}

// Same contract, every request retried with jittered exponential backoff. The wrapped service
// cannot be told how much time is left, so the budget only bounds the waits between tries.
export function withRetry(service: WeatherService, options: RetryOptions = {}): WeatherService {
  return {
    getForecast(cityId) {
      return retryWithBackoff(function () {
        return service.getForecast(cityId)
      }, options)
    },
  }
}

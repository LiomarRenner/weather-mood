import { describe, expect, it, vi } from 'vitest'
import { createMockWeatherService } from './mock-weather-service'
import { backoffDelay, nextDelay, parseRetryAfter, retryWithBackoff, WeatherRequestError, withRetry } from './retry'

const BASE_DELAY_MS = 100
const DELAYS = [
  { attempt: 0, delay: 100 },
  { attempt: 1, delay: 200 },
  { attempt: 2, delay: 400 },
] as const
const OTHER_BASE_DELAY_MS = 50
const OTHER_BASE_THIRD_DELAY_MS = 200
const TWO_FAILURES = 2
const THREE_ATTEMPTS = 3
// random() returning 1 (never true of Math.random) makes the jittered wait the full backoff
const NO_JITTER = { random: () => 1 } as const
const SECOND_MS = 1000
const RETRY_AFTER_S = 3
const CAP_MS = 10_000
const OVER_CAP_S = 11
const HALF = 0.5
const NOW_MS = Date.parse('2027-01-01T12:00:00Z')
const BUDGET_MS = 1000
const SLOW_TRY_MS = 900

function recordingWait(): { readonly delays: number[]; readonly wait: (durationMs: number) => Promise<void> } {
  const delays: number[] = []
  return {
    delays,
    wait(durationMs) {
      delays.push(durationMs)
      return Promise.resolve()
    },
  }
}

describe('backoffDelay', () => {
  it.each(DELAYS)('waits $delay ms after failed try $attempt', ({ attempt, delay }) => {
    expect(backoffDelay(attempt, BASE_DELAY_MS)).toBe(delay)
  })

  it('scales with another base delay', () => {
    expect(backoffDelay(DELAYS[2].attempt, OTHER_BASE_DELAY_MS)).toBe(OTHER_BASE_THIRD_DELAY_MS)
  })
})

describe('withRetry (with the mock service)', () => {
  it('succeeds after transient failures, backing off exponentially', async () => {
    const clock = recordingWait()
    const mock = createMockWeatherService({ latencyMs: 0, failuresBeforeSuccess: TWO_FAILURES })
    const service = withRetry(mock, { attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, wait: clock.wait, ...NO_JITTER })

    const response = await service.getForecast('london')

    expect(response.timezone).toBe('Europe/London')
    expect(clock.delays).toEqual([DELAYS[0].delay, DELAYS[1].delay])
  })

  it('gives up after the last attempt and rethrows the error', async () => {
    const clock = recordingWait()
    const mock = createMockWeatherService({ latencyMs: 0, shouldFail: true })
    const getForecast = vi.spyOn(mock, 'getForecast')
    const service = withRetry(mock, { attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, wait: clock.wait, ...NO_JITTER })

    await expect(service.getForecast('london')).rejects.toThrow('Mock weather request failed for london')
    expect(getForecast).toHaveBeenCalledTimes(THREE_ATTEMPTS)
    expect(clock.delays).toHaveLength(TWO_FAILURES)
  })
})

describe('retryWithBackoff', () => {
  it('does not retry an error marked as not retryable', async () => {
    const task = vi.fn().mockRejectedValue(new WeatherRequestError('Bad request', false))
    const clock = recordingWait()

    await expect(retryWithBackoff(task, { wait: clock.wait })).rejects.toThrow('Bad request')
    expect(task).toHaveBeenCalledOnce()
    expect(clock.delays).toEqual([])
  })

  it('retries a plain error until the attempts run out', async () => {
    const task = vi.fn().mockRejectedValue(new Error('Socket closed'))
    const clock = recordingWait()

    await expect(retryWithBackoff(task, { attempts: THREE_ATTEMPTS, wait: clock.wait, ...NO_JITTER })).rejects.toThrow('Socket closed')
    expect(task).toHaveBeenCalledTimes(THREE_ATTEMPTS)
    expect(clock.delays).toHaveLength(TWO_FAILURES)
  })
})

describe('nextDelay', () => {
  const base = { attempt: 1, baseDelayMs: BASE_DELAY_MS, maxRetryAfterMs: CAP_MS } as const

  it('picks a random wait between zero and the backoff', () => {
    expect(nextDelay({ ...base, random: 0 })).toBe(0)
    expect(nextDelay({ ...base, random: HALF })).toBe(DELAYS[1].delay * HALF)
  })

  it('never comes back sooner than Retry-After asks', () => {
    expect(nextDelay({ ...base, random: HALF, retryAfterMs: RETRY_AFTER_S * SECOND_MS })).toBe(RETRY_AFTER_S * SECOND_MS)
  })

  it('keeps the backoff when it is longer than Retry-After', () => {
    expect(nextDelay({ ...base, random: 1, retryAfterMs: 0 })).toBe(DELAYS[1].delay)
  })

  it('gives up when Retry-After is longer than the cap', () => {
    expect(nextDelay({ ...base, random: HALF, retryAfterMs: OVER_CAP_S * SECOND_MS })).toBeUndefined()
  })
})

describe('parseRetryAfter', () => {
  it('reads a number of seconds', () => {
    expect(parseRetryAfter(String(RETRY_AFTER_S), NOW_MS)).toBe(RETRY_AFTER_S * SECOND_MS)
  })

  it('reads an HTTP date as the time left until it', () => {
    const date = new Date(NOW_MS + RETRY_AFTER_S * SECOND_MS).toUTCString()
    expect(parseRetryAfter(date, NOW_MS)).toBe(RETRY_AFTER_S * SECOND_MS)
  })

  it('treats a date in the past as no wait', () => {
    expect(parseRetryAfter(new Date(NOW_MS - SECOND_MS).toUTCString(), NOW_MS)).toBe(0)
  })

  it('ignores a missing or unreadable header', () => {
    expect(parseRetryAfter(null, NOW_MS)).toBeUndefined()
    expect(parseRetryAfter('soon', NOW_MS)).toBeUndefined()
    expect(parseRetryAfter('-5', NOW_MS)).toBeUndefined()
    expect(parseRetryAfter('a 1', NOW_MS)).toBeUndefined()
  })

  it('accepts only the IMF-fixdate form of a date', () => {
    expect(parseRetryAfter('Fri Jan  1 12:00:03 2027', NOW_MS)).toBeUndefined()
  })
})

describe('retryWithBackoff total budget', () => {
  function fakeClock() {
    let time = 0
    return {
      now: () => time,
      advance(ms: number) { time += ms },
      wait(ms: number) {
        time += ms
        return Promise.resolve()
      },
    }
  }

  it('gives each try the time left in the budget', async () => {
    const clock = fakeClock()
    const remaining: number[] = []
    const task = vi.fn(function ({ remainingMs }: { remainingMs: number }) {
      remaining.push(remainingMs)
      clock.advance(BASE_DELAY_MS)
      return Promise.reject(new Error('Socket closed'))
    })

    await expect(retryWithBackoff(task, {
      attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, totalTimeoutMs: BUDGET_MS, now: clock.now, wait: clock.wait, ...NO_JITTER,
    })).rejects.toThrow('Socket closed')

    expect(remaining).toEqual([BUDGET_MS, BUDGET_MS - BASE_DELAY_MS - DELAYS[0].delay, BUDGET_MS - BASE_DELAY_MS - BASE_DELAY_MS - DELAYS[0].delay - DELAYS[1].delay])
  })

  it('fails at once when the next wait would end past the budget', async () => {
    const clock = fakeClock()
    const task = vi.fn(function () {
      clock.advance(SLOW_TRY_MS)
      return Promise.reject(new Error('Socket closed'))
    })

    await expect(retryWithBackoff(task, {
      attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, totalTimeoutMs: BUDGET_MS, now: clock.now, wait: clock.wait, ...NO_JITTER,
    })).rejects.toThrow('Socket closed')
    expect(task).toHaveBeenCalledOnce()
  })

  it('stops when the wait itself ran past the budget', async () => {
    const clock = fakeClock()
    const task = vi.fn().mockRejectedValue(new Error('Socket closed'))
    // A timer that fires late: the wait takes the whole budget
    function lateWait(): Promise<void> {
      return clock.wait(BUDGET_MS)
    }

    await expect(retryWithBackoff(task, { totalTimeoutMs: BUDGET_MS, now: clock.now, wait: lateWait, ...NO_JITTER })).rejects.toThrow('Socket closed')
    expect(task).toHaveBeenCalledOnce()
  })

  it('fails at once when Retry-After fits the cap but not the budget', async () => {
    const clock = fakeClock()
    const task = vi.fn().mockRejectedValue(new WeatherRequestError('Too many', true, { retryAfterMs: RETRY_AFTER_S * SECOND_MS }))

    await expect(retryWithBackoff(task, { totalTimeoutMs: BUDGET_MS, now: clock.now, wait: clock.wait })).rejects.toThrow('Too many')
    expect(task).toHaveBeenCalledOnce()
  })

  it('does not wait when Retry-After is longer than the cap', async () => {
    const clock = fakeClock()
    const task = vi.fn().mockRejectedValue(new WeatherRequestError('Too many', true, { retryAfterMs: OVER_CAP_S * SECOND_MS }))

    await expect(retryWithBackoff(task, { now: clock.now, wait: clock.wait })).rejects.toThrow('Too many')
    expect(task).toHaveBeenCalledOnce()
  })
})

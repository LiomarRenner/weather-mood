import { describe, expect, it, vi } from 'vitest'
import { createMockWeatherService } from './mock-weather-service'
import { backoffDelay, retryWithBackoff, WeatherRequestError, withRetry } from './retry'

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
    const service = withRetry(mock, { attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, wait: clock.wait })

    const response = await service.getForecast('london')

    expect(response.timezone).toBe('Europe/London')
    expect(clock.delays).toEqual([DELAYS[0].delay, DELAYS[1].delay])
  })

  it('gives up after the last attempt and rethrows the error', async () => {
    const clock = recordingWait()
    const mock = createMockWeatherService({ latencyMs: 0, shouldFail: true })
    const getForecast = vi.spyOn(mock, 'getForecast')
    const service = withRetry(mock, { attempts: THREE_ATTEMPTS, baseDelayMs: BASE_DELAY_MS, wait: clock.wait })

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

    await expect(retryWithBackoff(task, { attempts: THREE_ATTEMPTS, wait: clock.wait })).rejects.toThrow('Socket closed')
    expect(task).toHaveBeenCalledTimes(THREE_ATTEMPTS)
    expect(clock.delays).toHaveLength(TWO_FAILURES)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { CITIES } from '../cities'
import { type CityId } from '../types'
import { createMockWeatherService } from './mock-weather-service'
import {
  buildForecastUrl,
  createOpenMeteoWeatherService,
  FORECAST_DAYS,
  isRetryableStatus,
  type FetchLike,
} from './open-meteo-weather-service'

const HTTP = {
  ok: 200,
  notFound: 404,
  clientClosed: 499,
  tooMany: 429,
  serverError: 500,
  unavailable: 503,
} as const
const THREE_ATTEMPTS = 3
const SHORT_TIMEOUT_MS = 5
const TWO_CALLS = 2
const NO_WAIT = { attempts: THREE_ATTEMPTS, wait: () => Promise.resolve(), random: () => 0 } as const
const RETRY_AFTER_S = 2
const MS_PER_SECOND = 1000
const RETRY_AFTER_MS = RETRY_AFTER_S * MS_PER_SECOND
const LONG_TIMEOUT_MS = 10_000
const SHORT_BUDGET_MS = 50
const OVER_CAP_S = 60

function jsonResponse(body: unknown, status: number = HTTP.ok, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers })
}

async function tokyoPayload(): Promise<unknown> {
  return createMockWeatherService({ latencyMs: 0 }).getForecast('tokyo')
}

describe('buildForecastUrl', () => {
  it('asks for the city coordinates, the forecast week and the city timezone', () => {
    const tokyo = CITIES.find(city => city.id === 'tokyo')
    if (!tokyo) throw new Error('Tokyo missing from CITIES')
    const url = new URL(buildForecastUrl(tokyo))

    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(String(tokyo.latitude))
    expect(url.searchParams.get('longitude')).toBe(String(tokyo.longitude))
    expect(url.searchParams.get('timezone')).toBe('auto')
    expect(url.searchParams.get('forecast_days')).toBe(String(FORECAST_DAYS))
  })
})

describe('isRetryableStatus', () => {
  it.each([HTTP.tooMany, HTTP.serverError, HTTP.unavailable])('retries %i', status => {
    expect(isRetryableStatus(status)).toBe(true)
  })

  it.each([HTTP.clientClosed, HTTP.notFound, HTTP.ok])('does not retry %i', status => {
    expect(isRetryableStatus(status)).toBe(false)
  })
})

describe('createOpenMeteoWeatherService', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the validated response', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledOnce()
  })

  it.each([HTTP.tooMany, HTTP.unavailable])('retries a %i and then succeeds', async status => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>()
      .mockResolvedValueOnce(jsonResponse({}, status))
      .mockResolvedValueOnce(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledTimes(TWO_CALLS)
  })

  it.each([HTTP.tooMany, HTTP.unavailable])('waits as long as Retry-After asks on a %i', async status => {
    const payload = await tokyoPayload()
    const waits: number[] = []
    const request = vi.fn<FetchLike>()
      .mockResolvedValueOnce(jsonResponse({}, status, { 'Retry-After': String(RETRY_AFTER_S) }))
      .mockResolvedValueOnce(jsonResponse(payload))
    const retry = { ...NO_WAIT, wait(ms: number) { waits.push(ms); return Promise.resolve() } }
    const service = createOpenMeteoWeatherService({ fetch: request, retry })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(waits).toEqual([RETRY_AFTER_MS])
  })

  it('fails at once when a 429 asks to wait longer than the cap', async () => {
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse({}, HTTP.tooMany, { 'Retry-After': String(OVER_CAP_S) }))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).rejects.toThrow('responded 429')
    expect(request).toHaveBeenCalledOnce()
  })

  it('ends a request when the load budget runs out, before its own timeout', async () => {
    vi.useFakeTimers()
    const start = Date.now()
    let abortedAfterMs = -1
    const request = vi.fn<FetchLike>().mockImplementation(function (_url, { signal }) {
      return new Promise(function (_resolve, reject) {
        signal.addEventListener('abort', function () {
          abortedAfterMs = Date.now() - start
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })
    const retry = { ...NO_WAIT, attempts: 1, totalTimeoutMs: SHORT_BUDGET_MS }
    const service = createOpenMeteoWeatherService({ fetch: request, timeoutMs: LONG_TIMEOUT_MS, retry })

    const result = expect(service.getForecast('tokyo')).rejects.toThrow('Aborted')
    await vi.runAllTimersAsync()
    await result
    expect(abortedAfterMs).toBe(SHORT_BUDGET_MS)
  })

  it('gives up after every attempt answers 503 and rethrows', async () => {
    const request = vi.fn<FetchLike>().mockImplementation(() => Promise.resolve(jsonResponse({}, HTTP.unavailable)))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).rejects.toThrow('responded 503')
    expect(request).toHaveBeenCalledTimes(THREE_ATTEMPTS)
  })

  it('rejects an unknown city without calling the API', async () => {
    const request = vi.fn<FetchLike>()
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('atlantis' as CityId)).rejects.toThrow('Unknown city atlantis')
    expect(request).not.toHaveBeenCalled()
  })

  it('does not retry a response that fails validation', async () => {
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse({ current: {} }))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).rejects.toThrow('failed validation')
    expect(request).toHaveBeenCalledOnce()
  })

  it('does not retry a 404', async () => {
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse({}, HTTP.notFound))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).rejects.toThrow('responded 404')
    expect(request).toHaveBeenCalledOnce()
  })

  it('aborts a request that runs past the timeout, on every attempt', async () => {
    vi.useFakeTimers()
    const request = vi.fn<FetchLike>().mockImplementation(function (_url, { signal }) {
      return new Promise(function (_resolve, reject) {
        signal.addEventListener('abort', function () {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })
    const service = createOpenMeteoWeatherService({ fetch: request, timeoutMs: SHORT_TIMEOUT_MS, retry: NO_WAIT })

    const result = expect(service.getForecast('tokyo')).rejects.toThrow('Aborted')
    await vi.runAllTimersAsync()
    await result
    expect(request).toHaveBeenCalledTimes(THREE_ATTEMPTS)
  })

  it('clears the timeout once a request succeeds', async () => {
    const payload = await tokyoPayload()
    vi.useFakeTimers()
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, timeoutMs: SHORT_TIMEOUT_MS, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('retries a network failure', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledTimes(TWO_CALLS)
  })

  it('retries a 200 whose body is not JSON', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>()
      .mockResolvedValueOnce(new Response('<html>Sign in to the network</html>', { status: HTTP.ok }))
      .mockResolvedValueOnce(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledTimes(TWO_CALLS)
  })
})

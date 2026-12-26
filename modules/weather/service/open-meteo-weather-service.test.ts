import { describe, expect, it, vi } from 'vitest'
import { CITIES } from '../cities'
import { createMockWeatherService } from './mock-weather-service'
import {
  buildForecastUrl,
  createOpenMeteoWeatherService,
  isRetryableStatus,
  type FetchLike,
} from './open-meteo-weather-service'

const HTTP = { ok: 200, notFound: 404, tooMany: 429, unavailable: 503 } as const
const THREE_ATTEMPTS = 3
const SHORT_TIMEOUT_MS = 5
const TWO_CALLS = 2
const NO_WAIT = { attempts: THREE_ATTEMPTS, wait: () => Promise.resolve() } as const

function jsonResponse(body: unknown, status: number = HTTP.ok): Response {
  return new Response(JSON.stringify(body), { status })
}

async function tokyoPayload(): Promise<unknown> {
  return createMockWeatherService({ latencyMs: 0 }).getForecast('tokyo')
}

describe('buildForecastUrl', () => {
  it('asks for current and 7 daily values in the city timezone', () => {
    const tokyo = CITIES.find(city => city.id === 'tokyo')
    if (!tokyo) throw new Error('Tokyo missing from CITIES')
    const url = new URL(buildForecastUrl(tokyo))

    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(String(tokyo.latitude))
    expect(url.searchParams.get('current')).toBe('temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code')
    expect(url.searchParams.get('daily')).toBe('weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max')
    expect(url.searchParams.get('timezone')).toBe('auto')
    expect(url.searchParams.get('forecast_days')).toBe('7')
  })
})

describe('isRetryableStatus', () => {
  it('retries rate limits and server errors only', () => {
    expect(isRetryableStatus(HTTP.tooMany)).toBe(true)
    expect(isRetryableStatus(HTTP.unavailable)).toBe(true)
    expect(isRetryableStatus(HTTP.notFound)).toBe(false)
  })
})

describe('createOpenMeteoWeatherService', () => {
  it('returns the validated response', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>().mockResolvedValue(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledOnce()
  })

  it('retries a 503 and then succeeds', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>()
      .mockResolvedValueOnce(jsonResponse({}, HTTP.unavailable))
      .mockResolvedValueOnce(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledTimes(TWO_CALLS)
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
    const request = vi.fn<FetchLike>().mockImplementation(function (_url, { signal }) {
      return new Promise(function (_resolve, reject) {
        signal.addEventListener('abort', function () {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })
    const service = createOpenMeteoWeatherService({ fetch: request, timeoutMs: SHORT_TIMEOUT_MS, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).rejects.toThrow('Aborted')
    expect(request).toHaveBeenCalledTimes(THREE_ATTEMPTS)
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

  it('retries a 429 and then succeeds', async () => {
    const payload = await tokyoPayload()
    const request = vi.fn<FetchLike>()
      .mockResolvedValueOnce(jsonResponse({}, HTTP.tooMany))
      .mockResolvedValueOnce(jsonResponse(payload))
    const service = createOpenMeteoWeatherService({ fetch: request, retry: NO_WAIT })

    await expect(service.getForecast('tokyo')).resolves.toEqual(payload)
    expect(request).toHaveBeenCalledTimes(TWO_CALLS)
  })
})

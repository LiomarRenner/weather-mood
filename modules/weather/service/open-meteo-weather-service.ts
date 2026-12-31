import { CITIES } from '../cities'
import { type City, type CityId } from '../types'
import { type OpenMeteoForecastResponse } from './open-meteo'
import { openMeteoForecastSchema } from './open-meteo-schema'
import { parseRetryAfter, retryWithBackoff, type RetryOptions, WeatherRequestError } from './retry'
import { type WeatherService } from './weather-service'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const CURRENT_FIELDS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'wind_speed_10m',
  'weather_code',
] as const
const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
] as const

export const FORECAST_DAYS = 7
// 3 tries of 6 s plus the backoff fit the 20 s budget (RetryOptions.totalTimeoutMs)
const DEFAULT_TIMEOUT_MS = 6000
const TOO_MANY_REQUESTS = 429
const SERVER_ERROR_MIN = 500

export type FetchLike = (url: string, init: { readonly signal: AbortSignal }) => Promise<Response>

export type OpenMeteoServiceOptions = {
  readonly fetch?: FetchLike
  // Per try, and never past the load's total budget (RetryOptions.totalTimeoutMs);
  // the request is aborted when it runs out
  readonly timeoutMs?: number
  readonly retry?: RetryOptions
}

// timezone=auto: daily dates are local to the city, not to the device
export function buildForecastUrl(city: City): string {
  const params = [
    ['latitude', String(city.latitude)],
    ['longitude', String(city.longitude)],
    ['current', CURRENT_FIELDS.join(',')],
    ['daily', DAILY_FIELDS.join(',')],
    ['timezone', 'auto'],
    ['forecast_days', String(FORECAST_DAYS)],
  ] as const
  const query = params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')
  return `${FORECAST_URL}?${query}`
}

export function isRetryableStatus(status: number): boolean {
  return status === TOO_MANY_REQUESTS || status >= SERVER_ERROR_MIN
}

// A 429 or 503 may say how long to wait (Retry-After); the retry honors it
function responseError(response: Response, now: () => number): WeatherRequestError {
  const retryable = isRetryableStatus(response.status)
  const retryAfterMs = retryable ? parseRetryAfter(response.headers.get('Retry-After'), now()) : undefined
  return new WeatherRequestError(`Open-Meteo responded ${response.status}`, retryable, { retryAfterMs })
}

type FetchContext = {
  readonly request: FetchLike
  readonly timeoutMs: number
  readonly now: () => number
}

async function fetchForecast(url: string, context: FetchContext): Promise<OpenMeteoForecastResponse> {
  const { request, timeoutMs, now } = context
  const controller = new AbortController()
  const timer = setTimeout(function () {
    controller.abort()
  }, timeoutMs)

  try {
    const response = await request(url, { signal: controller.signal })
    if (!response.ok) throw responseError(response, now)
    // A body that is not JSON (a cut-off transfer, a captive portal page) throws a
    // SyntaxError and is retried; JSON of the wrong shape will not change, so it is not
    const result = openMeteoForecastSchema.safeParse(await response.json())
    if (!result.success) {
      throw new WeatherRequestError('Open-Meteo response failed validation', false, { cause: result.error })
    }
    return result.data
  } finally {
    clearTimeout(timer)
  }
}

// Live data, no API key needed. Each load retries with jittered backoff inside a total budget.
export function createOpenMeteoWeatherService(options: OpenMeteoServiceOptions = {}): WeatherService {
  const request: FetchLike = options.fetch ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  // One clock for the budget and for Retry-After dates
  const now = options.retry?.now ?? Date.now
  const retry = { ...options.retry, now }

  return {
    getForecast(cityId: CityId) {
      const city = CITIES.find(candidate => candidate.id === cityId)
      if (!city) return Promise.reject(new WeatherRequestError(`Unknown city ${cityId}`, false))
      const url = buildForecastUrl(city)
      return retryWithBackoff(function ({ remainingMs }) {
        return fetchForecast(url, { request, timeoutMs: Math.min(timeoutMs, remainingMs), now })
      }, retry)
    },
  }
}

import { CITIES } from '../cities'
import { type CityId } from '../types'
import { CITY_FIXTURES, METRIC_CURRENT_UNITS, METRIC_DAILY_UNITS, type DayFixture } from './mock-fixtures'
import { type OpenMeteoDaily, type OpenMeteoForecastResponse } from './open-meteo'
import { type WeatherService } from './weather-service'

export type MockWeatherServiceOptions = {
  // Simulated network latency per request
  readonly latencyMs?: number
  // Forces every request to reject, to exercise the error and retry states
  readonly shouldFail?: boolean
  // Rejects this many requests first, then answers normally (to exercise retries)
  readonly failuresBeforeSuccess?: number
}

const DEFAULT_LATENCY_MS = 1200
const MOCK_GENERATION_TIME_MS = 0.05

function wait(durationMs: number): Promise<void> {
  return new Promise(function (resolve) {
    setTimeout(resolve, durationMs)
  })
}

// The API returns one array per variable rather than one object per day
function toDailyColumns(days: readonly DayFixture[]): OpenMeteoDaily {
  return {
    time: days.map(day => day.date),
    weather_code: days.map(day => day.code),
    temperature_2m_max: days.map(day => day.max),
    temperature_2m_min: days.map(day => day.min),
    precipitation_probability_max: days.map(day => day.rain),
  }
}

// Returns canned data shaped exactly like the Open-Meteo forecast response
export function createMockWeatherService(options: MockWeatherServiceOptions = {}): WeatherService {
  const latencyMs = options.latencyMs ?? DEFAULT_LATENCY_MS
  const shouldFail = options.shouldFail ?? false
  let failuresLeft = options.failuresBeforeSuccess ?? 0

  async function getForecast(cityId: CityId): Promise<OpenMeteoForecastResponse> {
    await wait(latencyMs)

    const city = CITIES.find(candidate => candidate.id === cityId)
    const failNow = failuresLeft > 0
    if (failNow) failuresLeft -= 1
    if (shouldFail || failNow || !city) {
      throw new Error(`Mock weather request failed for ${cityId}`)
    }

    const fixture = CITY_FIXTURES[cityId]

    return {
      latitude: city.latitude,
      longitude: city.longitude,
      generationtime_ms: MOCK_GENERATION_TIME_MS,
      utc_offset_seconds: fixture.utcOffsetSeconds,
      timezone: fixture.timezone,
      timezone_abbreviation: fixture.timezoneAbbreviation,
      elevation: fixture.elevation,
      current_units: METRIC_CURRENT_UNITS,
      current: fixture.current,
      daily_units: METRIC_DAILY_UNITS,
      daily: toDailyColumns(fixture.daily),
    }
  }

  return { getForecast }
}

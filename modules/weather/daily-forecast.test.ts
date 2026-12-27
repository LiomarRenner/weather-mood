import { describe, expect, it } from 'vitest'
import { mapWeatherCode, toDailyForecast } from './commands'
import { createMockWeatherService } from './service/mock-weather-service'
import { METRIC_CURRENT_UNITS, METRIC_DAILY_UNITS, CITY_FIXTURES } from './service/mock-fixtures'
import { type OpenMeteoDaily, type OpenMeteoForecastResponse } from './service/open-meteo'
import { FORECAST_DAYS } from './service/open-meteo-weather-service'

function responseWith(daily: OpenMeteoDaily): OpenMeteoForecastResponse {
  return {
    latitude: 0,
    longitude: 0,
    generationtime_ms: 0,
    utc_offset_seconds: 0,
    timezone: 'GMT',
    timezone_abbreviation: 'GMT',
    elevation: 0,
    current_units: METRIC_CURRENT_UNITS,
    current: CITY_FIXTURES.london.current,
    daily_units: METRIC_DAILY_UNITS,
    daily,
  }
}

// Per-day objects keep the numbers out of bare array literals (no-magic-numbers)
const DAYS = [
  { date: '2026-12-26', code: 63, max: 12.4, min: 6.2, rain: 90, condition: 'rain' },
  { date: '2026-12-27', code: 0, max: 9.8, min: 3.1, rain: null, condition: 'clear' },
  { date: '2026-12-28', code: 95, max: 14.1, min: 8.7, rain: 75, condition: 'storm' },
] as const

const DAILY: OpenMeteoDaily = {
  time: DAYS.map(day => day.date),
  weather_code: DAYS.map(day => day.code),
  temperature_2m_max: DAYS.map(day => day.max),
  temperature_2m_min: DAYS.map(day => day.min),
  precipitation_probability_max: DAYS.map(day => day.rain),
}

describe('toDailyForecast', () => {
  it('zips the daily arrays into one domain object per day', () => {
    expect(toDailyForecast(responseWith(DAILY))).toEqual(DAYS.map(day => ({
      date: day.date,
      isToday: day === DAYS[0],
      condition: day.condition,
      maxCelsius: day.max,
      minCelsius: day.min,
      precipitationChancePercent: day.rain,
    })))
  })

  it('drops days without a weather code or temperatures', () => {
    const daily = {
      ...DAILY,
      weather_code: DAILY.weather_code.map((code, index) => (index === 0 ? null : code)),
      temperature_2m_min: DAILY.temperature_2m_min.map((min, index) => (index === DAYS.length - 1 ? null : min)),
    }
    expect(toDailyForecast(responseWith(daily)).map(day => day.date)).toEqual(['2026-12-27'])
  })

  it('drops a middle day without a maximum temperature', () => {
    const daily = {
      ...DAILY,
      temperature_2m_max: DAILY.temperature_2m_max.map((max, index) => (index === 1 ? null : max)),
    }
    expect(toDailyForecast(responseWith(daily)).map(day => day.date)).toEqual(['2026-12-26', '2026-12-28'])
  })

  it('falls back to a null rain chance when the API sends fewer values than days', () => {
    const daily = { ...DAILY, precipitation_probability_max: DAILY.precipitation_probability_max.slice(0, 1) }
    expect(toDailyForecast(responseWith(daily)).map(day => day.precipitationChancePercent))
      .toEqual([DAYS[0].rain, null, null])
  })

  // Regression: "Today" used to follow the position in the filtered list
  it('keeps tomorrow from becoming Today when the first day is dropped', () => {
    const daily = { ...DAILY, weather_code: DAILY.weather_code.map((code, index) => (index === 0 ? null : code)) }
    const days = toDailyForecast(responseWith(daily))
    expect(days.map(day => day.isToday)).toEqual([false, false])
  })

  it('returns an empty list when the API sends no days', () => {
    const empty = { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_probability_max: [] }
    expect(toDailyForecast(responseWith(empty))).toEqual([])
  })

  it('maps a full mocked week for every city', async () => {
    const service = createMockWeatherService({ latencyMs: 0 })
    for (const cityId of Object.keys(CITY_FIXTURES) as (keyof typeof CITY_FIXTURES)[]) {
      const days = toDailyForecast(await service.getForecast(cityId))
      expect(days).toHaveLength(FORECAST_DAYS)
      expect(days).toEqual(CITY_FIXTURES[cityId].daily.map((day, index) => ({
        date: day.date,
        isToday: index === 0,
        condition: mapWeatherCode(day.code),
        maxCelsius: day.max,
        minCelsius: day.min,
        precipitationChancePercent: day.rain,
      })))
    }
  })
})

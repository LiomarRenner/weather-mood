import { describe, expect, it } from 'vitest'
import { dayLabel, forecastDayAccessibilityLabel, forecastTitle, formatPrecipitationChance } from './commands'
import { type DailyForecast } from './types'

const WEEK = 7
const DAY_CASES = [
  { date: '2026-12-27', label: 'Sunday' },
  { date: '2026-12-28', label: 'Monday' },
  { date: '2027-01-02', label: 'Saturday' },
] as const

const RAIN_CASES = [
  { percent: 0, label: '0%' },
  { percent: 37.6, label: '38%' },
  { percent: null, label: '–' },
] as const

const DAY: DailyForecast = {
  date: '2026-12-26',
  isToday: true,
  condition: 'rain',
  maxCelsius: 12.4,
  minCelsius: 6.2,
  precipitationChancePercent: 90,
}

describe('dayLabel', () => {
  it('calls the API\'s first day Today, whatever its date', () => {
    expect(dayLabel({ date: '2026-12-31', isToday: true })).toBe('Today')
  })

  it.each(DAY_CASES)('names $date as $label', ({ date, label }) => {
    expect(dayLabel({ date, isToday: false })).toBe(label)
  })

  it('falls back to the raw date when it cannot be parsed', () => {
    expect(dayLabel({ date: 'not-a-date', isToday: false })).toBe('not-a-date')
  })
})

describe('formatPrecipitationChance', () => {
  it.each(RAIN_CASES)('formats $percent as $label', ({ percent, label }) => {
    expect(formatPrecipitationChance(percent)).toBe(label)
  })
})

describe('forecastDayAccessibilityLabel', () => {
  it('reads the whole row as one sentence', () => {
    expect(forecastDayAccessibilityLabel(DAY, 'metric')).toBe('Today, Rain, low 6°C, high 12°C, 90% chance of rain')
  })

  it('follows the unit system', () => {
    expect(forecastDayAccessibilityLabel({ ...DAY, isToday: false }, 'imperial')).toBe('Saturday, Rain, low 43°F, high 54°F, 90% chance of rain')
  })

  it('says when the chance of rain is unknown', () => {
    const day = { ...DAY, precipitationChancePercent: null }
    expect(forecastDayAccessibilityLabel(day, 'metric')).toContain('chance of rain unknown')
  })
})

describe('forecastTitle', () => {
  it('counts the days, today included, and names the unit', () => {
    expect(forecastTitle(WEEK, 'metric')).toBe('7-day forecast, °C')
    expect(forecastTitle(1, 'imperial')).toBe('1-day forecast, °F')
  })
})

import { describe, expect, it } from 'vitest'
import { dayLabel, forecastDayAccessibilityLabel, formatPrecipitationChance } from './commands'
import { type DailyForecast } from './types'

const SECOND_DAY = 1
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
  condition: 'rain',
  maxCelsius: 12.4,
  minCelsius: 6.2,
  precipitationChancePercent: 90,
}

describe('dayLabel', () => {
  it('calls the first day Today, whatever its date', () => {
    expect(dayLabel('2026-12-31', 0)).toBe('Today')
  })

  it.each(DAY_CASES)('names $date as $label', ({ date, label }) => {
    expect(dayLabel(date, SECOND_DAY)).toBe(label)
  })

  it('falls back to the raw date when it cannot be parsed', () => {
    expect(dayLabel('not-a-date', SECOND_DAY)).toBe('not-a-date')
  })
})

describe('formatPrecipitationChance', () => {
  it.each(RAIN_CASES)('formats $percent as $label', ({ percent, label }) => {
    expect(formatPrecipitationChance(percent)).toBe(label)
  })
})

describe('forecastDayAccessibilityLabel', () => {
  it('reads the whole row as one sentence', () => {
    expect(forecastDayAccessibilityLabel(DAY, 0, 'metric')).toBe('Today, Rain, high 12°C, low 6°C, 90% chance of rain')
  })

  it('follows the unit system', () => {
    expect(forecastDayAccessibilityLabel(DAY, SECOND_DAY, 'imperial')).toBe('Saturday, Rain, high 54°F, low 43°F, 90% chance of rain')
  })

  it('says when the chance of rain is unknown', () => {
    const day = { ...DAY, precipitationChancePercent: null }
    expect(forecastDayAccessibilityLabel(day, 0, 'metric')).toContain('chance of rain unknown')
  })
})

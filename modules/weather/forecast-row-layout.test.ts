import { describe, expect, it } from 'vitest'
import { forecastColumnTexts, formatCompactTemperature, formatTemperature, layoutForFontScale } from './commands'

const MINUS = '−'

// Celsius inputs and font scales, named so the no-magic-numbers rule stays on
const CELSIUS = { freezing: -4, mild: 12.4, fahrenheitBelowZero: -20, hot: 40, negativeZero: -0.4 } as const
const SCALE = { default: 1, justBelow: 1.29, threshold: 1.3, largest: 2 } as const

describe('formatCompactTemperature', () => {
  it('uses the typographic minus sign and drops the unit letter', () => {
    expect(formatCompactTemperature(CELSIUS.freezing, 'metric')).toBe(`${MINUS}4°`)
    expect(formatCompactTemperature(CELSIUS.mild, 'metric')).toBe('12°')
  })

  it('converts to Fahrenheit', () => {
    expect(formatCompactTemperature(CELSIUS.fahrenheitBelowZero, 'imperial')).toBe(`${MINUS}4°`)
    expect(formatCompactTemperature(CELSIUS.hot, 'imperial')).toBe('104°')
  })

  it('never shows negative zero', () => {
    expect(formatCompactTemperature(CELSIUS.negativeZero, 'metric')).toBe('0°')
  })

  it('leaves the hyphen to the screen reader text', () => {
    expect(formatTemperature(CELSIUS.freezing, 'metric')).toBe('-4°C')
  })
})

describe('layoutForFontScale', () => {
  it('keeps one line below 1.3x', () => {
    expect(layoutForFontScale(SCALE.default)).toBe('inline')
    expect(layoutForFontScale(SCALE.justBelow)).toBe('inline')
  })

  it('splits the row in two from 1.3x', () => {
    expect(layoutForFontScale(SCALE.threshold)).toBe('stacked')
    expect(layoutForFontScale(SCALE.largest)).toBe('stacked')
  })
})

describe('forecastColumnTexts', () => {
  const DAYS = [
    { date: '2027-01-01', isToday: true, condition: 'rain', minCelsius: CELSIUS.freezing, maxCelsius: CELSIUS.mild, precipitationChancePercent: 100 },
    { date: '2027-01-02', isToday: false, condition: 'clear', minCelsius: CELSIUS.negativeZero, maxCelsius: CELSIUS.hot, precipitationChancePercent: null },
  ] as const

  it('lists every value of each column, as the rows show it', () => {
    expect(forecastColumnTexts(DAYS, 'metric')).toEqual({
      min: [`${MINUS}4°`, '0°'],
      max: ['12°', '40°'],
      precipitation: ['100%', '–'],
    })
  })

  it('converts the temperatures to the selected unit', () => {
    expect(forecastColumnTexts(DAYS, 'imperial').max).toEqual(['54°', '104°'])
  })
})

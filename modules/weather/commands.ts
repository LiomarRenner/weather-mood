// commands.ts: pure business logic of the weather module (no React, no React Native)
import { type ThemeOverride } from '@/core/theme/tokens'
import { CONDITION_PALETTES } from './palettes'
import { type OpenMeteoForecastResponse } from './service/open-meteo'
import {
  type CityId,
  type CurrentWeather,
  type DailyForecast,
  type UnitSystem,
  type WeatherCondition,
} from './types'

// --- Open-Meteo -> domain ---

// WMO weather interpretation codes used by Open-Meteo -> domain condition.
// Partly cloudy (2), overcast (3), fog (45, 48) and unknown codes fall back to cloudy.
const WMO_CONDITIONS: Readonly<Record<number, WeatherCondition>> = {
  0: 'clear', 1: 'clear', // clear sky, mainly clear
  51: 'rain', 53: 'rain', 55: 'rain', 56: 'rain', 57: 'rain', // drizzle
  61: 'rain', 63: 'rain', 65: 'rain', 66: 'rain', 67: 'rain', // rain
  80: 'rain', 81: 'rain', 82: 'rain', // rain showers
  71: 'snow', 73: 'snow', 75: 'snow', 77: 'snow', 85: 'snow', 86: 'snow', // snow
  95: 'storm', 96: 'storm', 99: 'storm', // thunderstorm (with or without hail)
} as const

export function mapWeatherCode(code: number): WeatherCondition {
  return WMO_CONDITIONS[code] ?? 'cloudy'
}

export function toCurrentWeather(cityId: CityId, response: OpenMeteoForecastResponse): CurrentWeather {
  const { current } = response

  return {
    cityId,
    condition: mapWeatherCode(current.weather_code),
    temperatureCelsius: current.temperature_2m,
    feelsLikeCelsius: current.apparent_temperature,
    humidityPercent: current.relative_humidity_2m,
    windSpeedKmh: current.wind_speed_10m,
  }
}

// Zips the API's index-aligned daily arrays into one object per day. Days without a
// weather code or temperatures are dropped; a missing rain chance stays null.
export function toDailyForecast(response: OpenMeteoForecastResponse): readonly DailyForecast[] {
  const { daily } = response

  return daily.time.flatMap(function (date, index) {
    const code = daily.weather_code[index]
    const maxCelsius = daily.temperature_2m_max[index]
    const minCelsius = daily.temperature_2m_min[index]
    if (code == null || maxCelsius == null || minCelsius == null) return []

    return [{
      date,
      isToday: index === 0,
      condition: mapWeatherCode(code),
      maxCelsius,
      minCelsius,
      precipitationChancePercent: daily.precipitation_probability_max[index] ?? null,
    }]
  })
}

// --- Units ---

const FAHRENHEIT_SCALE = 1.8
const FAHRENHEIT_OFFSET = 32
const KILOMETERS_PER_MILE = 1.609_344

export function celsiusToFahrenheit(celsius: number): number {
  return celsius * FAHRENHEIT_SCALE + FAHRENHEIT_OFFSET
}

export function kmhToMph(kmh: number): number {
  return kmh / KILOMETERS_PER_MILE
}

export function toggleUnitSystem(unit: UnitSystem): UnitSystem {
  return unit === 'metric' ? 'imperial' : 'metric'
}

// Math.round(-0.4) is -0; normalize so the UI never shows "-0°"
function roundForDisplay(value: number): number {
  return Math.round(value) || 0
}

function temperatureInUnit(celsius: number, unit: UnitSystem): number {
  return roundForDisplay(unit === 'metric' ? celsius : celsiusToFahrenheit(celsius))
}

export function unitSymbol(unit: UnitSystem): string {
  return unit === 'metric' ? '°C' : '°F'
}

// With the unit letter and an ASCII hyphen: "-4°C". Screen readers say "minus" for it
export function formatTemperature(celsius: number, unit: UnitSystem): string {
  return `${temperatureInUnit(celsius, unit)}${unitSymbol(unit)}`
}

const MINUS_SIGN = '\u2212'

// For lists whose header names the unit: "−4°", with the typographic minus sign (U+2212)
export function formatCompactTemperature(celsius: number, unit: UnitSystem): string {
  const value = temperatureInUnit(celsius, unit)
  return value < 0 ? `${MINUS_SIGN}${-value}°` : `${value}°`
}

export function formatWindSpeed(kmh: number, unit: UnitSystem): string {
  return unit === 'metric'
    ? `${roundForDisplay(kmh)} km/h`
    : `${roundForDisplay(kmhToMph(kmh))} mph`
}

export function formatHumidity(percent: number): string {
  return `${roundForDisplay(percent)}%`
}

export function formatPrecipitationChance(percent: number | null): string {
  return percent === null ? '–' : `${roundForDisplay(percent)}%`
}

// On screen, negative temperatures use the typographic minus sign (U+2212): "−4°C".
// Accessibility labels keep formatTemperature's hyphen, which screen readers say as "minus".
export function formatVisibleTemperature(celsius: number, unit: UnitSystem): string {
  return formatTemperature(celsius, unit).replace(/^-/, '\u2212')
}

// --- Mood ---

type TemperatureBand = 'cold' | 'cool' | 'mild' | 'warm'

// Upper bounds (exclusive, °C) of each band; anything above the last bound is warm
const COLD_BELOW_CELSIUS = 5
const COOL_BELOW_CELSIUS = 18
const MILD_BELOW_CELSIUS = 26

export function temperatureBand(celsius: number): TemperatureBand {
  if (celsius < COLD_BELOW_CELSIUS) return 'cold'
  if (celsius < COOL_BELOW_CELSIUS) return 'cool'
  if (celsius < MILD_BELOW_CELSIUS) return 'mild'
  return 'warm'
}

const MOOD_LINES: Readonly<Record<WeatherCondition, Readonly<Record<TemperatureBand, string>>>> = {
  clear: { cold: 'Crisp and bright', cool: 'Fresh and sunny', mild: 'Easy and golden', warm: 'Bright and warm' },
  cloudy: { cold: 'Gray and still', cool: 'Soft and muted', mild: 'Calm and mellow', warm: 'Warm and hazy' },
  rain: { cold: 'Cold and drizzly', cool: 'Cozy and rainy', mild: 'Mild and wet', warm: 'Warm and steamy' },
  snow: { cold: 'Quiet and frosty', cool: 'Soft and snowy', mild: 'Slushy and odd', warm: 'Strangely snowy' },
  storm: { cold: 'Wild and icy', cool: 'Restless and loud', mild: 'Electric and moody', warm: 'Heavy and electric' },
} as const

export function moodLine(condition: WeatherCondition, celsius: number): string {
  return MOOD_LINES[condition][temperatureBand(celsius)]
}

// --- Presentation ---

const CONDITION_LABELS: Readonly<Record<WeatherCondition, string>> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  snow: 'Snow',
  storm: 'Thunderstorm',
} as const

export function conditionLabel(condition: WeatherCondition): string {
  return CONDITION_LABELS[condition]
}

export function resolveConditionTheme(condition: WeatherCondition): ThemeOverride {
  return CONDITION_PALETTES[condition]
}

// Sunday first, matching Date.prototype.getUTCDay
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

// "Today" comes from the API's first day (see DailyForecast.isToday), never from the
// device clock or timezone; the weekday is read from the date itself.
export function dayLabel(day: Pick<DailyForecast, 'date' | 'isToday'>): string {
  if (day.isToday) return 'Today'
  const weekday = WEEKDAYS[new Date(`${day.date}T00:00:00Z`).getUTCDay()]
  return weekday ?? day.date
}

// Counts today, so a full response reads "7-day forecast, °C"; the rows show "°" alone
export function forecastTitle(dayCount: number, unit: UnitSystem): string {
  return `${dayCount}-day forecast, ${unitSymbol(unit)}`
}

// One sentence per row for screen readers: "Today, Rain, high 12°C, low 6°C, 90% chance of rain"
export function forecastDayAccessibilityLabel(day: DailyForecast, unit: UnitSystem): string {
  const rain = day.precipitationChancePercent === null
    ? 'chance of rain unknown'
    : `${formatPrecipitationChance(day.precipitationChancePercent)} chance of rain`
  return [
    dayLabel(day),
    conditionLabel(day.condition),
    `low ${formatTemperature(day.minCelsius, unit)}`,
    `high ${formatTemperature(day.maxCelsius, unit)}`,
    rain,
  ].join(', ')
}

// Sub-pixel differences left by layout rounding do not count as a misaligned pager
const ALIGNED_TOLERANCE_PX = 1

// Index of the page that is (mostly) visible for a horizontal offset
export function pageIndexForOffset(offset: number, pageWidth: number, pageCount: number): number {
  if (pageWidth <= 0 || pageCount <= 0) return 0
  const index = Math.round(offset / pageWidth)
  return Math.min(Math.max(index, 0), pageCount - 1)
}

// Offset that puts the selected city's page on screen, or null when the pager is already
// there or the city has no page yet. Covers a new page width (rotation) and pages that
// load late or shift the list. The selected city follows every settled swipe, so a city
// the user moved away from never pulls the pager back.
export type PagerPosition = {
  readonly pageCityIds: readonly CityId[]
  readonly selectedCityId: CityId
  readonly pageWidth: number
  readonly currentOffset: number
}

export function pagerAlignmentOffset({
  pageCityIds,
  selectedCityId,
  pageWidth,
  currentOffset,
}: PagerPosition): number | null {
  const index = pageCityIds.indexOf(selectedCityId)
  if (index < 0 || pageWidth <= 0) return null
  const offset = index * pageWidth
  return Math.abs(currentOffset - offset) < ALIGNED_TOLERANCE_PX ? null : offset
}

// --- Forecast row layout ---

// Row text grows up to twice its size; past that it would not fit a phone in two lines
export const FORECAST_ROW_MAX_FONT_SCALE = 2
// From this system font scale on, one line no longer fits the day, icon, rain and temperatures
const FORECAST_ROW_STACKED_FROM_SCALE = 1.3

// inline: day, icon, rain and temperatures on one line.
// stacked: day and temperatures, then icon and rain below.
export type ForecastRowLayout = 'inline' | 'stacked'

export function layoutForFontScale(fontScale: number): ForecastRowLayout {
  return fontScale >= FORECAST_ROW_STACKED_FROM_SCALE ? 'stacked' : 'inline'
}

// Every text each forecast column shows; the list sizes the column to the widest, so values line
// up from row to row without reserving room for extremes the list does not have
export function forecastColumnTexts(days: readonly DailyForecast[], unit: UnitSystem): {
  readonly min: readonly string[]
  readonly max: readonly string[]
  readonly precipitation: readonly string[]
} {
  return {
    min: days.map(function (day) { return formatCompactTemperature(day.minCelsius, unit) }),
    max: days.map(function (day) { return formatCompactTemperature(day.maxCelsius, unit) }),
    precipitation: days.map(function (day) { return formatPrecipitationChance(day.precipitationChancePercent) }),
  }
}

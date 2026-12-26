// Subset of the Open-Meteo forecast response (https://open-meteo.com/en/docs)
// requested with current=temperature_2m,apparent_temperature,relative_humidity_2m,
// wind_speed_10m,weather_code, daily=weather_code,temperature_2m_max,temperature_2m_min,
// precipitation_probability_max and the default metric units. Field names mirror the API.

export type OpenMeteoCurrentUnits = {
  readonly time: string
  readonly interval: string
  readonly temperature_2m: string
  readonly apparent_temperature: string
  readonly relative_humidity_2m: string
  readonly wind_speed_10m: string
  readonly weather_code: string
}

export type OpenMeteoCurrent = {
  readonly time: string
  readonly interval: number
  readonly temperature_2m: number
  readonly apparent_temperature: number
  readonly relative_humidity_2m: number
  readonly wind_speed_10m: number
  readonly weather_code: number
}

export type OpenMeteoDailyUnits = {
  readonly time: string
  readonly weather_code: string
  readonly temperature_2m_max: string
  readonly temperature_2m_min: string
  readonly precipitation_probability_max: string
}

// One array per variable, index-aligned with time (local dates, YYYY-MM-DD).
// The API returns null where a model has no value for that day.
export type OpenMeteoDaily = {
  readonly time: readonly string[]
  readonly weather_code: readonly (number | null)[]
  readonly temperature_2m_max: readonly (number | null)[]
  readonly temperature_2m_min: readonly (number | null)[]
  readonly precipitation_probability_max: readonly (number | null)[]
}

export type OpenMeteoForecastResponse = {
  readonly latitude: number
  readonly longitude: number
  readonly generationtime_ms: number
  readonly utc_offset_seconds: number
  readonly timezone: string
  readonly timezone_abbreviation: string
  readonly elevation: number
  readonly current_units: OpenMeteoCurrentUnits
  readonly current: OpenMeteoCurrent
  readonly daily_units: OpenMeteoDailyUnits
  readonly daily: OpenMeteoDaily
}

import { z } from 'zod'
import { type OpenMeteoForecastResponse } from './open-meteo'

const nullableNumbers = z.array(z.number().nullable())

const currentSchema = z.object({
  time: z.string(),
  interval: z.number(),
  temperature_2m: z.number(),
  apparent_temperature: z.number(),
  relative_humidity_2m: z.number(),
  wind_speed_10m: z.number(),
  weather_code: z.number(),
})

const dailySchema = z.object({
  time: z.array(z.string()),
  weather_code: nullableNumbers,
  temperature_2m_max: nullableNumbers,
  temperature_2m_min: nullableNumbers,
  precipitation_probability_max: nullableNumbers,
}).refine(function (daily) {
  const length = daily.time.length
  return [
    daily.weather_code,
    daily.temperature_2m_max,
    daily.temperature_2m_min,
    daily.precipitation_probability_max,
  ].every(values => values.length === length)
}, { message: 'Daily arrays must be index-aligned with daily.time' })

// Unknown keys are stripped, so only the fields the app reads reach the domain mapping
export const openMeteoForecastSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  generationtime_ms: z.number(),
  utc_offset_seconds: z.number(),
  timezone: z.string(),
  timezone_abbreviation: z.string(),
  elevation: z.number(),
  current_units: z.object({
    time: z.string(),
    interval: z.string(),
    temperature_2m: z.string(),
    apparent_temperature: z.string(),
    relative_humidity_2m: z.string(),
    wind_speed_10m: z.string(),
    weather_code: z.string(),
  }),
  current: currentSchema,
  daily_units: z.object({
    time: z.string(),
    weather_code: z.string(),
    temperature_2m_max: z.string(),
    temperature_2m_min: z.string(),
    precipitation_probability_max: z.string(),
  }),
  daily: dailySchema,
}) satisfies z.ZodType<OpenMeteoForecastResponse>

// Throws a ZodError when the payload does not match the requested fields
export function parseForecastResponse(payload: unknown): OpenMeteoForecastResponse {
  return openMeteoForecastSchema.parse(payload)
}

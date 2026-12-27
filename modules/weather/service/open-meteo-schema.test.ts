import { describe, expect, it } from 'vitest'
import { ZodError } from 'zod'
import { createMockWeatherService } from './mock-weather-service'
import { openMeteoForecastSchema, parseForecastResponse } from './open-meteo-schema'

async function validPayload(): Promise<Record<string, unknown>> {
  const response = await createMockWeatherService({ latencyMs: 0 }).getForecast('tokyo')
  return structuredClone(response) as Record<string, unknown>
}

describe('parseForecastResponse', () => {
  it('accepts a well-formed response', async () => {
    const payload = await validPayload()
    expect(parseForecastResponse(payload)).toEqual(payload)
  })

  it('strips fields the app did not ask for', async () => {
    const payload = { ...(await validPayload()), hourly: { time: [] } }
    expect(parseForecastResponse(payload)).not.toHaveProperty('hourly')
  })

  it('rejects a response without the daily block', async () => {
    const { daily: _daily, ...payload } = await validPayload()
    expect(() => parseForecastResponse(payload)).toThrow(ZodError)
  })

  it('rejects a temperature sent as text', async () => {
    const payload = await validPayload()
    const current = { ...(payload['current'] as object), temperature_2m: '21.5' }
    expect(() => parseForecastResponse({ ...payload, current })).toThrow(ZodError)
  })

  it.each([
    'time',
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'precipitation_probability_max',
  ])('rejects daily arrays of different lengths (short %s)', async field => {
    const payload = await validPayload()
    const daily = { ...(payload['daily'] as object), [field]: [] }
    const result = openMeteoForecastSchema.safeParse({ ...payload, daily })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map(issue => issue.path)).toEqual([['daily']])
  })

  it('rejects something that is not an object', () => {
    expect(() => parseForecastResponse('<html>Bad gateway</html>')).toThrow(ZodError)
  })
})

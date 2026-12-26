import { type CityId } from '../types'
import { type OpenMeteoCurrent, type OpenMeteoCurrentUnits, type OpenMeteoDailyUnits } from './open-meteo'

// Open-Meteo default (metric) units for the requested current fields
export const METRIC_CURRENT_UNITS: OpenMeteoCurrentUnits = {
  time: 'iso8601',
  interval: 'seconds',
  temperature_2m: '°C',
  apparent_temperature: '°C',
  relative_humidity_2m: '%',
  wind_speed_10m: 'km/h',
  weather_code: 'wmo code',
} as const

export const METRIC_DAILY_UNITS: OpenMeteoDailyUnits = {
  time: 'iso8601',
  weather_code: 'wmo code',
  temperature_2m_max: '°C',
  temperature_2m_min: '°C',
  precipitation_probability_max: '%',
} as const

// One forecast day; the mock service turns a week of these into the API's column arrays
export type DayFixture = {
  readonly date: string
  readonly code: number
  readonly max: number
  readonly min: number
  readonly rain: number | null
}

type CityFixture = {
  readonly timezone: string
  readonly timezoneAbbreviation: string
  readonly utcOffsetSeconds: number
  readonly elevation: number
  readonly current: OpenMeteoCurrent
  readonly daily: readonly DayFixture[]
}

// One fixed reading and week per city, chosen so every condition is represented
// (one null rain chance mirrors a gap in the API data):
// WMO 0 = clear sky, 3 = overcast, 63 = moderate rain, 73 = moderate snow, 95 = thunderstorm
export const CITY_FIXTURES: Readonly<Record<CityId, CityFixture>> = {
  'fortaleza': {
    timezone: 'America/Fortaleza',
    timezoneAbbreviation: 'GMT-3',
    utcOffsetSeconds: -10_800,
    elevation: 21,
    current: {
      time: '2026-10-22T14:00',
      interval: 900,
      temperature_2m: 30.6,
      apparent_temperature: 34.2,
      relative_humidity_2m: 66,
      wind_speed_10m: 22.3,
      weather_code: 0,
    },
    daily: [
      { date: '2026-10-22', code: 0, max: 31.2, min: 24.8, rain: 5 },
      { date: '2026-10-23', code: 1, max: 31.5, min: 25.1, rain: 3 },
      { date: '2026-10-24', code: 2, max: 30.8, min: 24.9, rain: 20 },
      { date: '2026-10-25', code: 80, max: 29.9, min: 24.2, rain: 65 },
      { date: '2026-10-26', code: 0, max: 31.0, min: 24.6, rain: 10 },
      { date: '2026-10-27', code: 1, max: 31.4, min: 25.0, rain: 5 },
      { date: '2026-10-28', code: 3, max: 30.6, min: 24.7, rain: null },
    ],
  },
  'sao-paulo': {
    timezone: 'America/Sao_Paulo',
    timezoneAbbreviation: 'GMT-3',
    utcOffsetSeconds: -10_800,
    elevation: 760,
    current: {
      time: '2026-10-22T14:00',
      interval: 900,
      temperature_2m: 19.4,
      apparent_temperature: 19.1,
      relative_humidity_2m: 78,
      wind_speed_10m: 9.7,
      weather_code: 3,
    },
    daily: [
      { date: '2026-10-22', code: 3, max: 21.4, min: 15.2, rain: 25 },
      { date: '2026-10-23', code: 61, max: 19.8, min: 14.8, rain: 70 },
      { date: '2026-10-24', code: 63, max: 18.2, min: 13.9, rain: 85 },
      { date: '2026-10-25', code: 80, max: 20.1, min: 14.5, rain: 60 },
      { date: '2026-10-26', code: 2, max: 23.5, min: 15.8, rain: 15 },
      { date: '2026-10-27', code: 1, max: 25.2, min: 16.9, rain: 5 },
      { date: '2026-10-28', code: 3, max: 22.0, min: 16.1, rain: 20 },
    ],
  },
  'london': {
    timezone: 'Europe/London',
    timezoneAbbreviation: 'GMT+1',
    utcOffsetSeconds: 3600,
    elevation: 23,
    current: {
      time: '2026-10-22T18:00',
      interval: 900,
      temperature_2m: 11.2,
      apparent_temperature: 8.9,
      relative_humidity_2m: 89,
      wind_speed_10m: 24.1,
      weather_code: 63,
    },
    daily: [
      { date: '2026-10-22', code: 63, max: 12.4, min: 8.1, rain: 90 },
      { date: '2026-10-23', code: 61, max: 13.1, min: 9.0, rain: 75 },
      { date: '2026-10-24', code: 3, max: 12.0, min: 7.6, rain: 40 },
      { date: '2026-10-25', code: 2, max: 13.6, min: 8.4, rain: 20 },
      { date: '2026-10-26', code: 80, max: 11.8, min: 7.2, rain: 65 },
      { date: '2026-10-27', code: 3, max: 12.5, min: 8.8, rain: 35 },
      { date: '2026-10-28', code: 45, max: 11.2, min: 6.9, rain: 30 },
    ],
  },
  'reykjavik': {
    timezone: 'Atlantic/Reykjavik',
    timezoneAbbreviation: 'GMT',
    utcOffsetSeconds: 0,
    elevation: 34,
    current: {
      time: '2026-10-22T17:00',
      interval: 900,
      temperature_2m: -2.4,
      apparent_temperature: -8.1,
      relative_humidity_2m: 82,
      wind_speed_10m: 27.8,
      weather_code: 73,
    },
    daily: [
      { date: '2026-10-22', code: 73, max: -0.8, min: -5.2, rain: 80 },
      { date: '2026-10-23', code: 71, max: 0.4, min: -3.9, rain: 60 },
      { date: '2026-10-24', code: 3, max: 1.2, min: -2.1, rain: 30 },
      { date: '2026-10-25', code: 75, max: -1.5, min: -6.0, rain: 85 },
      { date: '2026-10-26', code: 3, max: 0.1, min: -4.4, rain: 25 },
      { date: '2026-10-27', code: 0, max: -2.3, min: -7.1, rain: 5 },
      { date: '2026-10-28', code: 73, max: -0.6, min: -4.9, rain: 70 },
    ],
  },
  'tokyo': {
    timezone: 'Asia/Tokyo',
    timezoneAbbreviation: 'GMT+9',
    utcOffsetSeconds: 32_400,
    elevation: 40,
    current: {
      time: '2026-10-23T02:00',
      interval: 900,
      temperature_2m: 23.7,
      apparent_temperature: 26.4,
      relative_humidity_2m: 91,
      wind_speed_10m: 35.6,
      weather_code: 95,
    },
    daily: [
      { date: '2026-10-23', code: 95, max: 25.1, min: 20.2, rain: 95 },
      { date: '2026-10-24', code: 80, max: 23.4, min: 19.1, rain: 70 },
      { date: '2026-10-25', code: 61, max: 22.0, min: 18.4, rain: 55 },
      { date: '2026-10-26', code: 3, max: 21.8, min: 17.6, rain: 25 },
      { date: '2026-10-27', code: 1, max: 22.9, min: 17.9, rain: 10 },
      { date: '2026-10-28', code: 0, max: 24.1, min: 18.8, rain: 0 },
      { date: '2026-10-29', code: 2, max: 23.3, min: 19.0, rain: 15 },
    ],
  },
} as const

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadWeather } from './actions'
import { CITIES } from './cities'
import { createMockWeatherService } from './service/mock-weather-service'
import { type WeatherService } from './service/weather-service'
import { useWeatherStore } from './state'

// The store persists through MMKV, a native module; keep it in memory here
vi.mock('@/core/storage/mmkv-state-storage', () => {
  const memory = new Map<string, string>()
  return {
    mmkvStateStorage: {
      getItem: (name: string) => memory.get(name) ?? null,
      setItem: (name: string, value: string) => void memory.set(name, value),
      removeItem: (name: string) => void memory.delete(name),
    },
  }
})

const mock = createMockWeatherService({ latencyMs: 0 })

function failingFor(cityId: string): WeatherService {
  return {
    getForecast: id => (id === cityId ? Promise.reject(new Error(`down: ${id}`)) : mock.getForecast(id)),
  }
}

beforeEach(() => {
  useWeatherStore.setState({ status: 'loading', weatherByCity: {}, forecastByCity: {} })
})

describe('loadWeather', () => {
  it('keeps the cities that loaded when one of them fails', async () => {
    await loadWeather(failingFor('reykjavik'))

    const { status, weatherByCity, forecastByCity } = useWeatherStore.getState()
    expect(status).toBe('success')
    expect(Object.keys(weatherByCity)).toHaveLength(CITIES.length - 1)
    expect(weatherByCity.reykjavik).toBeUndefined()
    expect(forecastByCity.london?.length).toBeGreaterThan(0)
  })

  it('selects the first city that loaded when the saved city fails', async () => {
    useWeatherStore.setState({ selectedCityId: 'reykjavik' })

    await loadWeather(failingFor('reykjavik'))

    expect(useWeatherStore.getState().selectedCityId).toBe('fortaleza')
  })

  it('keeps the saved city when it loaded', async () => {
    useWeatherStore.setState({ selectedCityId: 'london' })

    await loadWeather(failingFor('reykjavik'))

    expect(useWeatherStore.getState().selectedCityId).toBe('london')
  })

  it('shows the error state only when no city loaded', async () => {
    await loadWeather(createMockWeatherService({ latencyMs: 0, shouldFail: true }))

    expect(useWeatherStore.getState().status).toBe('error')
  })

  it('shares a load that is already running instead of starting a second one', async () => {
    const getForecast = vi.fn(mock.getForecast)
    const service: WeatherService = { getForecast }

    await Promise.all([loadWeather(service), loadWeather(service)])

    expect(getForecast).toHaveBeenCalledTimes(CITIES.length)
  })

  it('starts a new load once the running one has finished', async () => {
    const getForecast = vi.fn(mock.getForecast)
    const service: WeatherService = { getForecast }

    await loadWeather(service)
    expect(getForecast).toHaveBeenCalledTimes(CITIES.length)

    await loadWeather(service)
    expect(getForecast).toHaveBeenCalledTimes(CITIES.length + CITIES.length)
  })
})

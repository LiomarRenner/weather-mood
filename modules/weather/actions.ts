// actions.ts: side effects of the weather module (service calls and store updates)
import { CITIES } from './cities'
import { toCurrentWeather, toDailyForecast } from './commands'
import { weatherService, type WeatherService } from './service'
import { useWeatherStore } from './state'
import {
  type CityId,
  type CurrentWeather,
  type DailyForecast,
  type ForecastByCity,
  type WeatherByCity,
} from './types'

type CityReading = {
  readonly current: CurrentWeather
  readonly daily: readonly DailyForecast[]
}

function indexByCity(readings: readonly CityReading[]): WeatherByCity {
  return Object.fromEntries(readings.map(function (reading) {
    return [reading.current.cityId, reading.current]
  }))
}

function indexForecastByCity(readings: readonly CityReading[]): ForecastByCity {
  return Object.fromEntries(readings.map(function (reading) {
    return [reading.current.cityId, reading.daily]
  }))
}

async function loadAllCities(service: WeatherService): Promise<void> {
  useWeatherStore.getState().setLoading()

  const results = await Promise.allSettled(CITIES.map(async function (city): Promise<CityReading> {
    const response = await service.getForecast(city.id)
    return { current: toCurrentWeather(city.id, response), daily: toDailyForecast(response) }
  }))
  const readings = results.flatMap(result => (result.status === 'fulfilled' ? [result.value] : []))

  // One city failing hides only that city; the error state is for when nothing loaded
  if (readings.length === 0) {
    useWeatherStore.getState().setFailed()
    return
  }
  const store = useWeatherStore.getState()
  const weatherByCity = indexByCity(readings)
  store.setWeather(weatherByCity, indexForecastByCity(readings))

  // If the saved city failed, the pager opens on the first city that loaded; select it
  // too, so the Forecast tab and the theme follow the city on screen
  const firstLoaded = readings[0]
  if (!weatherByCity[store.selectedCityId] && firstLoaded) store.selectCity(firstLoaded.current.cityId)
}

let pendingLoad: Promise<void> | null = null

// Loads every city at once: the pager needs each condition to animate between palettes,
// and one request per city brings both the current reading and the 7-day forecast.
// Both tabs can ask for a load; while one is running, callers share it, so an older,
// slower load can never overwrite a newer result. A caller that joins a running load
// gets that load's result, even if it passed a different service.
export function loadWeather(service: WeatherService = weatherService): Promise<void> {
  if (!pendingLoad) {
    pendingLoad = loadAllCities(service).finally(function () {
      pendingLoad = null
    })
  }
  return pendingLoad
}

// Called when the pager settles on a page; also switches the app theme (see theme-sync.ts)
export function settleOnCity(cityId: CityId): void {
  useWeatherStore.getState().selectCity(cityId)
}

export function toggleUnit(): void {
  useWeatherStore.getState().toggleUnit()
}

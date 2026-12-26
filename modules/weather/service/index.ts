import { createOpenMeteoWeatherService } from './open-meteo-weather-service'
import { type WeatherService } from './weather-service'

export { createMockWeatherService, type MockWeatherServiceOptions } from './mock-weather-service'
export { createOpenMeteoWeatherService, type OpenMeteoServiceOptions } from './open-meteo-weather-service'
export { withRetry, WeatherRequestError, type RetryOptions } from './retry'
export { type WeatherService } from './weather-service'

// App-wide instance: live Open-Meteo data. Swap in createMockWeatherService() for offline
// work, or createMockWeatherService({ shouldFail: true }) to see the error and retry states.
export const weatherService: WeatherService = createOpenMeteoWeatherService()

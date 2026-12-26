import { type CityId } from '../types'
import { type OpenMeteoForecastResponse } from './open-meteo'

// Data source contract. The mock and the Open-Meteo client both return the raw API shape
// (current conditions plus the daily forecast); mapping to the domain happens in commands.ts.
export type WeatherService = {
  readonly getForecast: (cityId: CityId) => Promise<OpenMeteoForecastResponse>
}

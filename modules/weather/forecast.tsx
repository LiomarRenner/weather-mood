import { type ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { useThemedStyles } from '@/core/theme'
import { UIText } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'
import { forecastTitle } from './commands'
import { ForecastDayRow } from './components/forecast-day-row'
import { ForecastEmpty, WeatherError, WeatherLoading } from './components/weather-status'
import { createStyles } from './styles'
import { type DailyForecast, type UnitSystem } from './types'
import { useForecastViewModel } from './view-model'

type ForecastListProps = {
  readonly cityName: string
  readonly days: readonly DailyForecast[]
  readonly unit: UnitSystem
}

function ForecastList({ cityName, days, unit }: ForecastListProps): ReactNode {
  const styles = useThemedStyles(createStyles)

  return (
    <ScrollView contentContainerStyle={styles.forecastContent}>
      <UIView paddingX="lg" paddingY="xl" gap="lg">
        <UIView gap="xs">
          <UIText variant="title" accessibilityRole="header">{cityName}</UIText>
          <UIText variant="label" color="textMuted">{forecastTitle(days.length)}</UIText>
        </UIView>
        <UIView style={styles.forecastList} accessibilityRole="list">
          {days.map(function (day, index) {
            return <ForecastDayRow key={day.date} day={day} index={index} unit={unit} />
          })}
        </UIView>
      </UIView>
    </ScrollView>
  )
}

// Daily forecast of the city selected on the home tab, in that city's palette
export function Forecast(): ReactNode {
  const styles = useThemedStyles(createStyles)
  const { status, cityName, days, unit, retry } = useForecastViewModel()

  return (
    <UIView style={styles.container}>
      {status === 'loading' && <WeatherLoading />}
      {status === 'error' && <WeatherError onRetry={retry} />}
      {status === 'success' && days.length === 0 && <ForecastEmpty cityName={cityName} onRetry={retry} />}
      {status === 'success' && days.length > 0 && <ForecastList cityName={cityName} days={days} unit={unit} />}
    </UIView>
  )
}

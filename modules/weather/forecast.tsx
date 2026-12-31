import { type ReactNode, useMemo } from 'react'
import { ScrollView, useWindowDimensions } from 'react-native'
import { useTheme, useThemedStyles } from '@/core/theme'
import { UIText } from '@/core/ui/ui-text'
import { resolveTextStyle } from '@/core/ui/ui-text/text-style'
import { columnWidth } from '@/core/ui/ui-text/text-width'
import { UIView } from '@/core/ui/ui-view'
import { FORECAST_ROW_MAX_FONT_SCALE, forecastColumnTexts, forecastTitle, layoutForFontScale } from './commands'
import { type ForecastColumns, ForecastDayRow } from './components/forecast-day-row'
import { ForecastEmpty, WeatherError, WeatherLoading } from './components/weather-status'
import { createStyles } from './styles'
import { type DailyForecast, type UnitSystem } from './types'
import { useForecastViewModel } from './view-model'

type ForecastListProps = {
  readonly cityName: string
  readonly days: readonly DailyForecast[]
  readonly unit: UnitSystem
}

type Typography = ReturnType<typeof useTheme>['typography']

type NumericColumn = {
  readonly texts: readonly string[]
  readonly variant: 'caption' | 'label'
  readonly weight: 'regular' | 'medium' | 'bold'
}

function numericColumnWidth(column: NumericColumn, typography: Typography, fontScale: number): number {
  const { fontSize, letterSpacing } = resolveTextStyle(typography, column.variant, column.weight)
  return columnWidth({
    texts: column.texts,
    fontSize,
    weight: column.weight,
    letterSpacing,
    fontScale,
    maxFontScale: FORECAST_ROW_MAX_FONT_SCALE,
  })
}

// Column widths and row layout for the current system font scale, shared by every row
function useForecastColumns(days: readonly DailyForecast[], unit: UnitSystem): ForecastColumns {
  const { fontScale } = useWindowDimensions()
  const { typography } = useTheme()

  return useMemo(function () {
    const texts = forecastColumnTexts(days, unit)
    return {
      layout: layoutForFontScale(fontScale),
      precipitationWidth: numericColumnWidth({ texts: texts.precipitation, variant: 'caption', weight: 'regular' }, typography, fontScale),
      minWidth: numericColumnWidth({ texts: texts.min, variant: 'label', weight: 'medium' }, typography, fontScale),
      maxWidth: numericColumnWidth({ texts: texts.max, variant: 'label', weight: 'bold' }, typography, fontScale),
    }
  }, [days, unit, fontScale, typography])
}

function ForecastList({ cityName, days, unit }: ForecastListProps): ReactNode {
  const styles = useThemedStyles(createStyles)
  const columns = useForecastColumns(days, unit)

  return (
    <ScrollView contentContainerStyle={styles.forecastContent}>
      <UIView paddingX="lg" paddingY="xl" gap="lg">
        <UIView gap="xs">
          <UIText variant="title" accessibilityRole="header">{cityName}</UIText>
          <UIText variant="label" color="textMuted">{forecastTitle(days.length, unit)}</UIText>
        </UIView>
        <UIView style={styles.forecastList} accessibilityRole="list">
          {days.map(function (day, index) {
            return <ForecastDayRow key={day.date} day={day} index={index} unit={unit} columns={columns} />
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

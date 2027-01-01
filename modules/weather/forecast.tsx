import { type ReactNode, useMemo } from 'react'
import { ScrollView, useWindowDimensions } from 'react-native'
import { useTheme, useThemedStyles } from '@/core/theme'
import { UIText } from '@/core/ui/ui-text'
import { maxFontScaleFor, resolveTextStyle } from '@/core/ui/ui-text/text-style'
import { columnWidth } from '@/core/ui/ui-text/text-width'
import { UIView } from '@/core/ui/ui-view'
import { forecastColumnTexts, forecastTitle, layoutForFontScale } from './commands'
import { FORECAST_COLUMN_TEXT, type ForecastColumns, ForecastDayRow } from './components/forecast-day-row'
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
type ColumnText = (typeof FORECAST_COLUMN_TEXT)[keyof typeof FORECAST_COLUMN_TEXT]

function numericColumn(texts: readonly string[], text: ColumnText, scale: { typography: Typography, fontScale: number }) {
  const { fontSize, letterSpacing } = resolveTextStyle(scale.typography, text.variant, text.weight)
  const minWidth = columnWidth({
    texts,
    fontSize,
    weight: text.weight,
    letterSpacing,
    fontScale: scale.fontScale,
    maxFontScale: maxFontScaleFor(scale.typography, text.variant),
  })
  return { minWidth }
}

// Column widths and row layout for the current system font scale, shared by every row
function useForecastColumns(days: readonly DailyForecast[], unit: UnitSystem): ForecastColumns {
  const { fontScale } = useWindowDimensions()
  const { typography } = useTheme()

  return useMemo(function () {
    const texts = forecastColumnTexts(days, unit)
    const scale = { typography, fontScale }
    return {
      layout: layoutForFontScale(fontScale),
      precipitation: numericColumn(texts.precipitation, FORECAST_COLUMN_TEXT.precipitation, scale),
      min: numericColumn(texts.min, FORECAST_COLUMN_TEXT.min, scale),
      max: numericColumn(texts.max, FORECAST_COLUMN_TEXT.max, scale),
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

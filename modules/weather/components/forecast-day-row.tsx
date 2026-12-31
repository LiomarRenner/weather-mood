import { memo, type ReactNode } from 'react'
import { useThemedStyles } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { UIText, type UITextVariant, type UITextWeight } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'
import {
  dayLabel,
  FORECAST_ROW_MAX_FONT_SCALE,
  type ForecastRowLayout,
  forecastDayAccessibilityLabel,
  formatCompactTemperature,
  formatPrecipitationChance,
} from '../commands'
import { createStyles } from '../styles'
import { type DailyForecast, type UnitSystem } from '../types'
import { CONDITION_ICONS } from './condition-icon'

// Text style of each numeric column; the list sizes the columns from the same values
export const FORECAST_COLUMN_TEXT = {
  precipitation: { variant: 'caption', weight: 'regular' },
  min: { variant: 'label', weight: 'medium' },
  max: { variant: 'label', weight: 'bold' },
} as const satisfies Record<string, { variant: UITextVariant, weight: UITextWeight }>

type ColumnStyle = { readonly minWidth: number }

// Shared by every row, so the numbers line up down the list. minWidth, not width: if a value
// renders wider than estimated (Bold Text, a fallback font), its column grows instead of cutting it
export type ForecastColumns = {
  readonly layout: ForecastRowLayout
  readonly precipitation: ColumnStyle
  readonly min: ColumnStyle
  readonly max: ColumnStyle
}

type ForecastDayRowProps = {
  readonly day: DailyForecast
  // Position in the list: every row but the first gets a divider above it
  readonly index: number
  readonly unit: UnitSystem
  readonly columns: ForecastColumns
}

// Read as one element by screen readers; the visible parts are hidden from them
function ForecastDayRowComponent({ day, index, unit, columns }: ForecastDayRowProps): ReactNode {
  const styles = useThemedStyles(createStyles)
  const stacked = columns.layout === 'stacked'
  const rowStyle = [
    stacked ? styles.forecastRowStacked : styles.forecastRow,
    index === 0 ? undefined : styles.forecastRowDivider,
  ]

  const dayText = (
    <UIText
      variant="label"
      weight={day.isToday ? 'bold' : 'medium'}
      maxFontSizeMultiplier={FORECAST_ROW_MAX_FONT_SCALE}
      // Shrinks a long day name rather than breaking it mid-word
      numberOfLines={1}
      adjustsFontSizeToFit
      style={styles.forecastDay}
    >
      {dayLabel(day)}
    </UIText>
  )
  const conditionAndRain = (
    <>
      <UIIcon name={CONDITION_ICONS[day.condition]} color="tint" />
      <UIView style={styles.row} gap="xs">
        <UIIcon name="drop" color="muted" size="xs" />
        <UIText
          variant={FORECAST_COLUMN_TEXT.precipitation.variant}
          weight={FORECAST_COLUMN_TEXT.precipitation.weight}
          color="textMuted"
          numeric
          numberOfLines={1}
          maxFontSizeMultiplier={FORECAST_ROW_MAX_FONT_SCALE}
          style={[styles.forecastNumber, columns.precipitation]}
        >
          {formatPrecipitationChance(day.precipitationChancePercent)}
        </UIText>
      </UIView>
    </>
  )
  const temperatures = (
    <UIView style={styles.row} gap="sm">
      <UIText
        variant={FORECAST_COLUMN_TEXT.min.variant}
        weight={FORECAST_COLUMN_TEXT.min.weight}
        color="textMuted"
        numeric
        numberOfLines={1}
        maxFontSizeMultiplier={FORECAST_ROW_MAX_FONT_SCALE}
        style={[styles.forecastNumber, columns.min]}
      >
        {formatCompactTemperature(day.minCelsius, unit)}
      </UIText>
      <UIText
        variant={FORECAST_COLUMN_TEXT.max.variant}
        weight={FORECAST_COLUMN_TEXT.max.weight}
        numeric
        numberOfLines={1}
        maxFontSizeMultiplier={FORECAST_ROW_MAX_FONT_SCALE}
        style={[styles.forecastNumber, columns.max]}
      >
        {formatCompactTemperature(day.maxCelsius, unit)}
      </UIText>
    </UIView>
  )

  return (
    <UIView
      style={rowStyle}
      paddingX="md"
      paddingY="sm"
      gap={stacked ? 'xs' : 'md'}
      accessible
      accessibilityLabel={forecastDayAccessibilityLabel(day, unit)}
    >
      {stacked
        ? (
          <>
            <UIView style={styles.row} gap="md">
              {dayText}
              {temperatures}
            </UIView>
            <UIView style={styles.row} gap="md">{conditionAndRain}</UIView>
          </>
        )
        : (
          <>
            {dayText}
            {conditionAndRain}
            {temperatures}
          </>
        )}
    </UIView>
  )
}

export const ForecastDayRow = memo(ForecastDayRowComponent)

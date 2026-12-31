import { memo, type ReactNode } from 'react'
import { useThemedStyles } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { UIText } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'
import {
  dayLabel,
  forecastDayAccessibilityLabel,
  formatPrecipitationChance,
  formatTemperature,
} from '../commands'
import { createStyles } from '../styles'
import { type DailyForecast, type UnitSystem } from '../types'
import { CONDITION_ICONS } from './condition-icon'

type ForecastDayRowProps = {
  readonly day: DailyForecast
  // Position in the list: every row but the first gets a divider above it
  readonly index: number
  readonly unit: UnitSystem
}

// Read as one element by screen readers; the visible parts are hidden from them
function ForecastDayRowComponent({ day, index, unit }: ForecastDayRowProps): ReactNode {
  const styles = useThemedStyles(createStyles)
  const rowStyle = index === 0 ? styles.forecastRow : [styles.forecastRow, styles.forecastRowDivider]

  return (
    <UIView
      style={rowStyle}
      paddingX="md"
      paddingY="sm"
      gap="md"
      accessible
      accessibilityLabel={forecastDayAccessibilityLabel(day, unit)}
    >
      <UIText variant="label" weight={day.isToday ? 'bold' : 'medium'} style={styles.forecastDay}>
        {dayLabel(day)}
      </UIText>
      <UIIcon name={CONDITION_ICONS[day.condition]} color="tint" />
      <UIView style={styles.row} gap="xs">
        <UIIcon name="drop" color="muted" size="xs" />
        <UIText variant="caption" color="textMuted" numeric>{formatPrecipitationChance(day.precipitationChancePercent)}</UIText>
      </UIView>
      <UIView style={styles.forecastTemperatures} gap="sm">
        <UIText variant="label" color="textMuted" numeric>{formatTemperature(day.minCelsius, unit)}</UIText>
        <UIText variant="label" weight="bold" numeric>{formatTemperature(day.maxCelsius, unit)}</UIText>
      </UIView>
    </UIView>
  )
}

export const ForecastDayRow = memo(ForecastDayRowComponent)

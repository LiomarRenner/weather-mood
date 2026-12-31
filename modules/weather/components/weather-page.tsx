import { memo, useMemo, type ReactNode } from 'react'
import { useThemedStyles } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { UIPressable } from '@/core/ui/ui-pressable'
import { UIText } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'
import { conditionLabel, formatTemperature, formatVisibleTemperature, moodLine } from '../commands'
import { useUnitSystem } from '../state'
import { createStyles } from '../styles'
import { useUnitToggle, type WeatherPage as WeatherPageData } from '../view-model'
import { CONDITION_ICONS } from './condition-icon'
import { WeatherDetails } from './weather-details'

const UNIT_HINTS = {
  metric: 'Switches to Fahrenheit and miles per hour',
  imperial: 'Switches to Celsius and kilometers per hour',
} as const

type WeatherPageProps = {
  readonly page: WeatherPageData
  readonly width: number
  readonly height: number
}

// One city: name and condition, then the temperature with the mood line right under it,
// then the detail row. Colors come from the global theme, which follows the
// settled page; only the background behind the pager is interpolated while dragging.
function WeatherPageComponent({ page, width, height }: WeatherPageProps): ReactNode {
  const styles = useThemedStyles(createStyles)
  const unit = useUnitSystem()
  const onToggleUnit = useUnitToggle()
  const { city, weather } = page

  const sizeStyle = useMemo(function () {
    return { width, height }
  }, [width, height])

  const temperature = formatTemperature(weather.temperatureCelsius, unit)

  return (
    <UIView style={sizeStyle} paddingX="lg" paddingY="xl">
      <UIView style={styles.pageSpaceAbove} />
      <UIView gap="lg">
        <UIView gap="xs">
          <UIText variant="title" accessibilityRole="header">{city.name}</UIText>
          <UIView style={styles.row} gap="sm">
            <UIIcon name={CONDITION_ICONS[weather.condition]} color="tint" />
            <UIText variant="label" color="textMuted">{conditionLabel(weather.condition)}</UIText>
          </UIView>
        </UIView>

        <UIView gap="xs">
          <UIPressable
            style={styles.temperature}
            onPress={onToggleUnit}
            accessibilityLabel={`Temperature ${temperature}`}
            accessibilityHint={UNIT_HINTS[unit]}
          >
            <UIText variant="display" numeric>{formatVisibleTemperature(weather.temperatureCelsius, unit)}</UIText>
          </UIPressable>
          <UIText variant="title">{moodLine(weather.condition, weather.temperatureCelsius)}</UIText>
        </UIView>

        <WeatherDetails weather={weather} unit={unit} />
      </UIView>
      <UIView style={styles.pageSpaceBelow} />
    </UIView>
  )
}

export const WeatherPage = memo(WeatherPageComponent)

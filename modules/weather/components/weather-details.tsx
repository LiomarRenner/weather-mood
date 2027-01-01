import { memo, type ReactNode } from 'react'
import { useThemedStyles } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { type UIIconName } from '@/core/ui/ui-icon/types'
import { UIText } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'
import { formatHumidity, formatTemperature, formatVisibleTemperature, formatWindSpeed } from '../commands'
import { createStyles } from '../styles'
import { type CurrentWeather, type UnitSystem } from '../types'

// Three columns still fit a phone up to 1.5x; past that the labels would break mid-word
const DETAIL_MAX_FONT_SCALE = 1.5

type DetailItemProps = {
  readonly icon: UIIconName
  readonly label: string
  readonly value: string
  // What screen readers say, when it differs from the visible value
  readonly spokenValue?: string
}

function DetailItem({ icon, label, value, spokenValue = value }: DetailItemProps): ReactNode {
  const styles = useThemedStyles(createStyles)

  // Read as one element: "Humidity, 78%"
  return (
    <UIView style={styles.detailItem} gap="xs" accessible accessibilityLabel={`${label}, ${spokenValue}`}>
      <UIIcon name={icon} color="tint" size="sm" />
      <UIText variant="caption" color="textMuted" maxFontSizeMultiplier={DETAIL_MAX_FONT_SCALE} style={styles.detailText}>
        {label}
      </UIText>
      {/* One line always: at large sizes on a narrow phone, "100 km/h" shrinks instead of breaking at the slash */}
      <UIText
        variant="label"
        weight="bold"
        numeric
        maxFontSizeMultiplier={DETAIL_MAX_FONT_SCALE}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.detailText}
      >
        {value}
      </UIText>
    </UIView>
  )
}

type WeatherDetailsProps = {
  readonly weather: CurrentWeather
  readonly unit: UnitSystem
}

function WeatherDetailsComponent({ weather, unit }: WeatherDetailsProps): ReactNode {
  const styles = useThemedStyles(createStyles)

  return (
    <UIView style={styles.details} padding="md" gap="sm">
      <DetailItem
        icon="thermometer"
        label="Feels like"
        value={formatVisibleTemperature(weather.feelsLikeCelsius, unit)}
        spokenValue={formatTemperature(weather.feelsLikeCelsius, unit)}
      />
      <DetailItem icon="drop" label="Humidity" value={formatHumidity(weather.humidityPercent)} />
      <DetailItem icon="wind" label="Wind" value={formatWindSpeed(weather.windSpeedKmh, unit)} />
    </UIView>
  )
}

export const WeatherDetails = memo(WeatherDetailsComponent)

import { useMemo, type ReactNode } from 'react'
import { Text, type TextStyle } from 'react-native'
import { useTheme } from '@/core/theme'
import { resolveTextStyle } from './text-style'
import { type UITextProps } from './types'

const TABULAR_NUMS: TextStyle['fontVariant'] = ['tabular-nums']

export function UIText({
  variant = 'body',
  weight,
  color = 'text',
  numeric = false,
  style,
  ...props
}: UITextProps): ReactNode {
  const { typography, colors } = useTheme()

  const textStyle = useMemo(function () {
    const base = { ...resolveTextStyle(typography, variant, weight), color: colors[color] }
    return numeric ? { ...base, fontVariant: TABULAR_NUMS } : base
  }, [typography, colors, variant, weight, color, numeric])

  return (
    <Text
      accessibilityRole="text"
      maxFontSizeMultiplier={typography.maxFontScale}
      {...props}
      style={[textStyle, style]}
    />
  )
}

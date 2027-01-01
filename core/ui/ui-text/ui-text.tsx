import { useMemo, type ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useTheme } from '@/core/theme'
import { effectiveMaxFontScale, maxFontScaleFor, resolveTextStyle, withTabularNums } from './text-style'
import { type UITextProps } from './types'

export function UIText({
  variant = 'body',
  weight,
  color = 'text',
  numeric = false,
  style,
  maxFontSizeMultiplier,
  ...props
}: UITextProps): ReactNode {
  const { typography, colors } = useTheme()

  const textStyle = useMemo(function () {
    return { ...resolveTextStyle(typography, variant, weight), color: colors[color] }
  }, [typography, colors, variant, weight, color])

  // A fontVariant in the caller's style would replace the whole array, so merge them
  const numericStyle = useMemo(function () {
    return numeric ? { fontVariant: withTabularNums(StyleSheet.flatten(style)?.fontVariant) } : undefined
  }, [numeric, style])

  return (
    <Text
      accessibilityRole="text"
      {...props}
      // A caller may lower the variant's cap, never raise it
      maxFontSizeMultiplier={effectiveMaxFontScale(maxFontScaleFor(typography, variant), maxFontSizeMultiplier)}
      style={[textStyle, style, numericStyle]}
    />
  )
}

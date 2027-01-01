import { useMemo, type ReactNode } from 'react'
import { View } from 'react-native'
import { spacingTokens } from '@/core/theme'
import { resolveSpacingStyle } from './spacing-style'
import { type UIViewProps } from './types'

// Accessibility stays neutral by default so screen readers can reach nested controls.
// Opt in with accessible + accessibilityRole only when the block should be read as one element.
// Spacing reads the fixed tokens, not useTheme: a layout view never re-renders on a theme change
export function UIView({
  padding,
  paddingX,
  paddingY,
  margin,
  marginX,
  marginY,
  gap,
  style,
  ...props
}: UIViewProps): ReactNode {
  const spacingStyle = useMemo(function () {
    return resolveSpacingStyle(spacingTokens, { padding, paddingX, paddingY, margin, marginX, marginY, gap })
  }, [padding, paddingX, paddingY, margin, marginX, marginY, gap])

  return <View {...props} style={[spacingStyle, style]} />
}

import { type TextStyle } from 'react-native'
import { type ThemeTokens } from '@/core/theme/tokens'

type Typography = ThemeTokens['typography']
type Kerning = keyof Typography['kerning']

export type UITextVariant = keyof Typography['size']
export type UITextWeight = keyof Typography['family']

export type TextStyleTokens = {
  readonly fontSize: number
  readonly fontFamily: string
  readonly letterSpacing: number
}

const DEFAULT_WEIGHT: Record<UITextVariant, UITextWeight> = {
  display: 'display',
  title: 'bold',
  label: 'medium',
  body: 'regular',
  caption: 'regular',
} as const

// Heavier weights need tighter tracking
const KERNING_BY_WEIGHT: Record<UITextWeight, Kerning> = {
  display: 'tight',
  bold: 'standard',
  medium: 'standard',
  regular: 'open',
} as const

export function resolveTextStyle(
  typography: Typography,
  variant: UITextVariant,
  weight?: UITextWeight,
): TextStyleTokens {
  const resolvedWeight = weight ?? DEFAULT_WEIGHT[variant]

  return {
    fontSize: typography.size[variant],
    fontFamily: typography.family[resolvedWeight],
    letterSpacing: typography.kerning[KERNING_BY_WEIGHT[resolvedWeight]],
  }
}

// Largest system font scale a variant follows; a caller may pass a lower cap of its own
export function maxFontScaleFor(typography: Typography, variant: UITextVariant): number {
  return typography.maxFontScale[variant]
}

// The cap a text applies: a caller's own cap counts only when it is lower. React Native reads 0 as
// "no limit", so zero, negative and missing values fall back to the variant's cap
export function effectiveMaxFontScale(variantCap: number, requested?: number | null): number {
  return requested != null && requested > 0 ? Math.min(requested, variantCap) : variantCap
}

type FontVariant = NonNullable<TextStyle['fontVariant']>[number]

// Tabular figures added to whatever font variants the caller already asked for
export function withTabularNums(fontVariant?: readonly FontVariant[]): FontVariant[] {
  const variants = fontVariant ?? []
  return variants.includes('tabular-nums') ? [...variants] : [...variants, 'tabular-nums']
}

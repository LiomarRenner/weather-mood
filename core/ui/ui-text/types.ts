import { type TextProps } from 'react-native'
import { type UITextVariant, type UITextWeight } from './text-style'

export type UITextColor = 'text' | 'textMuted' | 'tint'

export type UITextProps = TextProps & {
  readonly variant?: UITextVariant
  readonly weight?: UITextWeight
  readonly color?: UITextColor
  // Tabular figures, so numbers keep the same width from row to row
  readonly numeric?: boolean
}

export { type UITextVariant, type UITextWeight }

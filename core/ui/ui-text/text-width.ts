import { GLYPH_WIDTHS_EM } from './glyph-widths'
import { type UITextWeight } from './text-style'

export type ColumnWidthInput = {
  // Every text the column can show; the column fits the widest
  readonly texts: readonly string[]
  readonly fontSize: number
  readonly weight: UITextWeight
  readonly letterSpacing: number
  // System font scale (Dynamic Type, Android font size) and the cap the text applies to it
  readonly fontScale: number
  readonly maxFontScale: number
}

type GlyphWidths = Readonly<Record<string, number>>

// Android lays text out on whole pixels and wraps a text that misses its box by a fraction of
// one, as "100%" did at the exact width; a tenth of an em keeps the widest value on one line
const SLACK_EM = 0.1

// A character the table does not have counts as the widest one it has, so the column only errs wider
function glyphWidth(widths: GlyphWidths, char: string): number {
  return widths[char] ?? Math.max(...Object.values(widths))
}

function textWidthEm(widths: GlyphWidths, text: string): number {
  let total = 0
  for (const char of text) total += glyphWidth(widths, char)
  return total
}

// Width, in points, of a column of numeric text (tabular digits), so values line up from row to row
export function columnWidth(input: ColumnWidthInput): number {
  const widths: GlyphWidths = GLYPH_WIDTHS_EM[input.weight]
  // Linear scaling: Android 14+ grows large text less than fontScale, so there this is an upper bound
  const scale = Math.min(input.fontScale, input.maxFontScale)
  const fontSize = input.fontSize * scale
  // Negative tracking is left unscaled, so the estimate only errs wider
  const tracking = input.letterSpacing * (input.letterSpacing < 0 ? 1 : scale)

  const widest = Math.max(0, ...input.texts.map(function (text) {
    return textWidthEm(widths, text) * fontSize + tracking * [...text].length
  }))
  return widest === 0 ? 0 : Math.ceil(widest + SLACK_EM * fontSize)
}

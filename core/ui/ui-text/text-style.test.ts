import { describe, expect, it } from 'vitest'
import { DefaultLightTheme } from '@/core/theme/tokens'
import { effectiveMaxFontScale, maxFontScaleFor, resolveTextStyle, withTabularNums } from './text-style'
import { columnWidth } from './text-width'

const { typography } = DefaultLightTheme
const LARGEST_SYSTEM_FONT_SCALE = 2
const TEXT_MAX_FONT_SCALE = 2
const LOWER_CAP = 1.5
const HIGHER_CAP = 3

describe('resolveTextStyle', () => {
  it('uses the variant default weight', () => {
    expect(resolveTextStyle(typography, 'display')).toEqual({
      fontSize: typography.size.display,
      fontFamily: typography.family.display,
      letterSpacing: typography.kerning.tight,
    })
  })

  it('lets an explicit weight override the default family', () => {
    const style = resolveTextStyle(typography, 'caption', 'medium')

    expect(style.fontSize).toBe(typography.size.caption)
    expect(style.fontFamily).toBe(typography.family.medium)
  })

  it('derives kerning from the resolved weight, not the variant', () => {
    expect(resolveTextStyle(typography, 'body').letterSpacing).toBe(typography.kerning.open)
    expect(resolveTextStyle(typography, 'body', 'display').letterSpacing).toBe(typography.kerning.tight)
    expect(resolveTextStyle(typography, 'display', 'bold').letterSpacing).toBe(typography.kerning.standard)
  })
})

describe('maxFontScaleFor', () => {
  it('stops the hero from growing past its cap at the largest system font size', () => {
    const hero = { texts: ['100°'], weight: 'display', letterSpacing: 0 } as const
    const fontSize = typography.size.display
    const maxFontScale = maxFontScaleFor(typography, 'display')

    const atLargest = columnWidth({ ...hero, fontSize, fontScale: LARGEST_SYSTEM_FONT_SCALE, maxFontScale })
    const atCap = columnWidth({ ...hero, fontSize, fontScale: maxFontScale, maxFontScale })
    const atDefault = columnWidth({ ...hero, fontSize, fontScale: 1, maxFontScale })

    expect(atLargest).toBe(atCap)
    expect(atLargest).toBeGreaterThan(atDefault)
  })
})

describe('effectiveMaxFontScale', () => {
  it('keeps a lower cap from the caller', () => {
    expect(effectiveMaxFontScale(TEXT_MAX_FONT_SCALE, LOWER_CAP)).toBe(LOWER_CAP)
  })

  it('never lets the caller raise the variant cap', () => {
    expect(effectiveMaxFontScale(TEXT_MAX_FONT_SCALE, HIGHER_CAP)).toBe(TEXT_MAX_FONT_SCALE)
  })

  it('uses the variant cap when the caller sets none, or zero, which would mean no limit', () => {
    expect(effectiveMaxFontScale(TEXT_MAX_FONT_SCALE)).toBe(TEXT_MAX_FONT_SCALE)
    expect(effectiveMaxFontScale(TEXT_MAX_FONT_SCALE, 0)).toBe(TEXT_MAX_FONT_SCALE)
  })
})

describe('withTabularNums', () => {
  it('turns on tabular figures when the style sets no font variant', () => {
    expect(withTabularNums()).toEqual(['tabular-nums'])
  })

  it('keeps the font variants the caller already set', () => {
    expect(withTabularNums(['small-caps'])).toEqual(['small-caps', 'tabular-nums'])
  })

  it('does not repeat tabular figures', () => {
    expect(withTabularNums(['tabular-nums'])).toEqual(['tabular-nums'])
  })
})

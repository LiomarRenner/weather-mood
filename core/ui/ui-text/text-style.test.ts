import { describe, expect, it } from 'vitest'
import { DefaultLightTheme } from '@/core/theme/tokens'
import { resolveTextStyle, withTabularNums } from './text-style'

const { typography } = DefaultLightTheme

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

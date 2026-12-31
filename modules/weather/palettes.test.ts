import { describe, expect, it } from 'vitest'
import { AA_NON_TEXT, AA_NORMAL_TEXT, blendColors, contrastRatio } from '@/core/theme/contrast'
import { DefaultDarkTheme, DefaultLightTheme } from '@/core/theme/tokens'
import { CONDITION_PALETTES } from './palettes'

const FOREGROUNDS = ['text', 'textMuted', 'tint', 'iconDefault'] as const
const BACKGROUNDS = ['background', 'surface'] as const

const EXPECTED_SCHEME = {
  clear: 'light',
  cloudy: 'light',
  rain: 'dark',
  snow: 'light',
  storm: 'dark',
} as const

describe('CONDITION_PALETTES', () => {
  for (const [condition, palette] of Object.entries(CONDITION_PALETTES)) {
    for (const foreground of FOREGROUNDS) {
      for (const background of BACKGROUNDS) {
        // All of these render small text (labels, captions, tab labels), so the
        // stricter normal-text threshold applies everywhere.
        it(`${condition}: ${foreground} on ${background} meets WCAG AA`, () => {
          const ratio = contrastRatio(palette.colors[foreground], palette.colors[background])
          expect(ratio).toBeGreaterThanOrEqual(AA_NORMAL_TEXT)
        })
      }
    }
  }

  // The inactive pager dot at rest: the tint at opacity.inactive over the page background.
  // Palettes override only colors; opacity comes from the shared tokens of every theme.
  // While dragging, the background is a blend of two pages for a moment; that is not covered.
  const themes = { ...CONDITION_PALETTES, defaultLight: DefaultLightTheme, defaultDark: DefaultDarkTheme }
  for (const [name, theme] of Object.entries(themes)) {
    it(`${name}: the inactive pager dot meets 3:1 against the background`, () => {
      const { tint, background } = theme.colors
      const dot = blendColors(tint, background, DefaultLightTheme.opacity.inactive)
      expect(contrastRatio(dot, background)).toBeGreaterThanOrEqual(AA_NON_TEXT)
    })
  }

  it('uses the owner-defined light/dark mode per condition', () => {
    for (const [condition, scheme] of Object.entries(EXPECTED_SCHEME)) {
      expect(CONDITION_PALETTES[condition as keyof typeof EXPECTED_SCHEME].scheme).toBe(scheme)
    }
  })

  it('pairs dark schemes with light status bar content', () => {
    for (const palette of Object.values(CONDITION_PALETTES)) {
      expect(palette.colors.statusBar).toBe(palette.scheme === 'dark' ? 'light' : 'dark')
    }
  })
})

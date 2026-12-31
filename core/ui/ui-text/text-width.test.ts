import { describe, expect, it } from 'vitest'
import { GLYPH_WIDTHS_EM } from './glyph-widths'
import { columnWidth } from './text-width'

const MINUS = '−'
// Named so the no-magic-numbers rule stays on
const FONT_SIZE = 10
const MAX_SCALE = 2
const ABOVE_MAX_SCALE = 3
const TRACKING = 1
// Room the function adds for Android's whole-pixel layout (SLACK_EM in text-width.ts)
const SLACK_EM = 0.1
const SLACK = SLACK_EM * FONT_SIZE
const base = { fontSize: FONT_SIZE, weight: 'regular', letterSpacing: 0, fontScale: 1, maxFontScale: MAX_SCALE } as const
const regular: Readonly<Record<string, number>> = GLYPH_WIDTHS_EM.regular

describe('columnWidth', () => {
  it('fits the widest text, rounded up to a whole point', () => {
    const digit = regular['0'] ?? 0
    const degree = regular['°'] ?? 0

    expect(columnWidth({ ...base, texts: ['5°', '10°'] })).toBe(Math.ceil((digit + digit + degree) * FONT_SIZE + SLACK))
  })

  it('counts the minus sign, so "−4°" is wider than "4°"', () => {
    expect(columnWidth({ ...base, texts: [`${MINUS}4°`] })).toBeGreaterThan(columnWidth({ ...base, texts: ['4°'] }))
  })

  it('gives three digits more room than two', () => {
    expect(columnWidth({ ...base, texts: ['128°'] })).toBeGreaterThan(columnWidth({ ...base, texts: ['88°'] }))
  })

  it('scales with the system font scale up to the cap', () => {
    const at1 = columnWidth({ ...base, texts: ['100%'] })
    const at2 = columnWidth({ ...base, texts: ['100%'], fontScale: MAX_SCALE })
    const at3 = columnWidth({ ...base, texts: ['100%'], fontScale: ABOVE_MAX_SCALE })

    const em = [...'100%'].reduce(function (sum, char) { return sum + (regular[char] ?? 0) }, 0)

    expect(at1).toBe(Math.ceil(em * FONT_SIZE + SLACK))
    expect(at2).toBe(Math.ceil((em * FONT_SIZE + SLACK) * MAX_SCALE))
    expect(at3).toBe(at2)
  })

  it('treats a character missing from the table as the widest glyph', () => {
    const widest = Math.max(...Object.values(regular))

    expect(columnWidth({ ...base, texts: ['F'] })).toBe(Math.ceil(widest * FONT_SIZE + SLACK))
  })

  it('adds positive tracking per character, scaled with the font', () => {
    const plain = columnWidth({ ...base, texts: ['10'], fontScale: MAX_SCALE })
    const tracked = columnWidth({ ...base, texts: ['10'], fontScale: MAX_SCALE, letterSpacing: TRACKING })

    // Two characters, each with the tracking doubled
    expect(tracked).toBe(plain + TRACKING * MAX_SCALE * '10'.length)
  })

  it('is zero for an empty column', () => {
    expect(columnWidth({ ...base, texts: [] })).toBe(0)
  })
})

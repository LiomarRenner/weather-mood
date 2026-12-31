import { describe, expect, it } from 'vitest'
import { pagerAlignmentOffset, type PagerPosition } from './commands'
import { type CityId } from './types'

// Three loaded pages; offsets are precomputed so the no-magic-numbers rule stays on
const PORTRAIT = { width: 400, saoPaulo: 400, london: 800, londonRounded: 800.4 } as const
const LANDSCAPE = { width: 900, london: 1800 } as const
const ALL_PAGES: readonly CityId[] = ['fortaleza', 'sao-paulo', 'london']

function position(overrides: Partial<PagerPosition>): PagerPosition {
  return {
    pageCityIds: ALL_PAGES,
    selectedCityId: 'london',
    pageWidth: PORTRAIT.width,
    currentOffset: 0,
    ...overrides,
  }
}

describe('pagerAlignmentOffset', () => {
  it('leaves an aligned pager alone, within rounding', () => {
    expect(pagerAlignmentOffset(position({ currentOffset: PORTRAIT.londonRounded }))).toBeNull()
  })

  it('moves to the same page at the new width after a rotation', () => {
    const rotated = position({ pageWidth: LANDSCAPE.width, currentOffset: PORTRAIT.london })
    expect(pagerAlignmentOffset(rotated)).toBe(LANDSCAPE.london)
  })

  it('moves to the selected city when its page loads after the pager opened', () => {
    expect(pagerAlignmentOffset(position({ pageCityIds: ['fortaleza', 'sao-paulo'] }))).toBeNull()
    expect(pagerAlignmentOffset(position({}))).toBe(PORTRAIT.london)
  })

  it('follows the selected city when an earlier page loads late and shifts the list', () => {
    const beforeLoad = position({ pageCityIds: ['sao-paulo', 'london'], currentOffset: PORTRAIT.saoPaulo })
    expect(pagerAlignmentOffset(beforeLoad)).toBeNull()
    expect(pagerAlignmentOffset(position({ currentOffset: PORTRAIT.saoPaulo }))).toBe(PORTRAIT.london)
  })

  it('does not pull back a user who settled on another city', () => {
    const settled = position({ selectedCityId: 'sao-paulo', currentOffset: PORTRAIT.saoPaulo })
    expect(pagerAlignmentOffset(settled)).toBeNull()
  })

  it('waits until the list is measured', () => {
    expect(pagerAlignmentOffset(position({ pageWidth: 0 }))).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { tabAccessibilityLabel } from './tab-accessibility-label'

const TAB_COUNT = 2

describe('tabAccessibilityLabel', () => {
  it('gives VoiceOver the tab role and position on iOS', () => {
    expect(tabAccessibilityLabel({ title: 'Home', index: 0, count: TAB_COUNT }, 'ios')).toBe('Home, tab, 1 of 2')
    expect(tabAccessibilityLabel({ title: 'Forecast', index: 1, count: TAB_COUNT }, 'ios')).toBe('Forecast, tab, 2 of 2')
  })

  it('leaves Android to TalkBack, which reads the label and role itself', () => {
    expect(tabAccessibilityLabel({ title: 'Home', index: 0, count: TAB_COUNT }, 'android')).toBeUndefined()
  })
})

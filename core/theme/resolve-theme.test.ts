import { describe, expect, it } from 'vitest'
import { resolveTheme } from './resolve-theme'
import { DefaultDarkTheme, DefaultLightTheme, type ThemeOverride } from './tokens'

const SCOPE: ThemeOverride = { scheme: 'dark', colors: { ...DefaultDarkTheme.colors, tint: '#111111' } }
const OVERRIDE: ThemeOverride = { scheme: 'light', colors: { ...DefaultLightTheme.colors, tint: '#222222' } }

describe('resolveTheme', () => {
  it('follows the system scheme when nothing overrides it', () => {
    expect(resolveTheme({ systemScheme: 'dark', scope: null, override: null }).colors).toBe(DefaultDarkTheme.colors)
    expect(resolveTheme({ systemScheme: null, scope: null, override: null }).scheme).toBe('light')
  })

  it('lets the app-wide override win over the system scheme', () => {
    const theme = resolveTheme({ systemScheme: 'dark', scope: null, override: OVERRIDE })
    expect(theme.colors).toBe(OVERRIDE.colors)
    expect(theme.isDark).toBe(false)
  })

  it('lets a palette scope win over the override and the system scheme', () => {
    const theme = resolveTheme({ systemScheme: 'light', scope: SCOPE, override: OVERRIDE })
    expect(theme.colors).toBe(SCOPE.colors)
    expect(theme.scheme).toBe('dark')
    expect(theme.spacing).toBe(DefaultDarkTheme.spacing)
  })
})

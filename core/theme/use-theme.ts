import { useColorScheme } from 'react-native'
import { useMemo, useRef } from 'react'
import { type ThemeTokens } from './tokens'
import { usePaletteScope } from './palette-scope'
import { resolveTheme, type ThemeState } from './resolve-theme'
import { useThemeOverride } from './theme-store'

export function useTheme(): ThemeState {
  // Still subscribed inside a scope: a system light/dark switch is rare, and hooks cannot be skipped
  const systemScheme = useColorScheme()
  const scope = usePaletteScope()
  // Inside a palette scope a global theme change does not re-render the component
  const override = useThemeOverride(scope === null)

  return useMemo(function () {
    return resolveTheme({ systemScheme, scope, override })
  }, [systemScheme, scope, override])
}

export function useThemedStyles<T>(factory: (theme: ThemeTokens) => T): T {
  const theme = useTheme() // theme holds every token

  const factoryRef = useRef(factory)
  factoryRef.current = factory

  // Pass the full token object to the factory
  return useMemo(() => factoryRef.current(theme), [theme])
}

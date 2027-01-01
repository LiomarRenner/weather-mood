import { useColorScheme } from 'react-native'
import { useMemo, useRef } from 'react'
import { type ThemeTokens } from './tokens'
import { usePaletteScope } from './palette-scope'
import { resolveTheme, type ThemeState } from './resolve-theme'
import { useThemeStore } from './theme-store'

export function useTheme(): ThemeState {
  const systemScheme = useColorScheme()
  const scope = usePaletteScope()
  // Inside a palette scope the selector always returns null, so a global theme change
  // does not re-render the component
  const override = useThemeStore(state => (scope === null ? state.override : null))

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

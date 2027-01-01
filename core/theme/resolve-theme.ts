import { DefaultDarkTheme, DefaultLightTheme, type ThemeOverride, type ThemeScheme, type ThemeTokens } from './tokens'

// State = theme tokens + system metadata
export type ThemeState = ThemeTokens & {
  readonly isDark: boolean
  readonly scheme: ThemeScheme
}

type ThemeSources = {
  readonly systemScheme: string | null | undefined
  readonly scope: ThemeOverride | null
  readonly override: ThemeOverride | null
}

// Which palette wins: a palette scope, then the app-wide override (e.g. the weather
// palette), then the system light/dark setting
export function resolveTheme({ systemScheme, scope, override }: ThemeSources): ThemeState {
  const palette = scope ?? override
  const scheme = palette?.scheme ?? (systemScheme === 'dark' ? 'dark' : 'light')
  const isDark = scheme === 'dark'
  const theme = isDark ? DefaultDarkTheme : DefaultLightTheme

  return {
    ...theme, // colors, spacing and typography
    colors: palette?.colors ?? theme.colors,
    isDark,
    scheme,
  }
}

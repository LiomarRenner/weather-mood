/**
 * Theme tokens: the color, spacing and typography values every screen reads.
 * Palette: light theme from Material Design Blue Grey; dark theme from the
 * GitHub Primer dark color scales.
 * Typography: Bricolage Grotesque (four static instances)
 */

export type ThemeTokens = {
  readonly colors: {
    readonly background: string
    readonly surface: string
    readonly text: string
    readonly textMuted: string
    readonly tint: string
    readonly iconDefault: string
    readonly border: string
    readonly statusBar: 'light' | 'dark'
  }
  readonly spacing: {
    readonly xs: number
    readonly sm: number
    readonly md: number
    readonly lg: number
    readonly xl: number
    readonly xxl: number
  }
readonly typography: {
    readonly family: {
      readonly regular: string // Body copy, captions and labels
      readonly medium: string  // Navigation labels and buttons
      readonly bold: string    // Titles, city names and highlighted numbers
      readonly display: string // Default for the display variant, the hero temperature (ExtraBold, display optical size)
    }
    readonly size: {
      readonly caption: number
      readonly body: number
      readonly label: number
      readonly title: number
      readonly display: number
    }
    readonly kerning: {
      readonly tight: number     // For the display weight (-1)
      readonly standard: number  // For the Bold and Medium weights (-0.4)
      readonly open: number      // For the Regular weight (0)
    }
    // Caps system font scaling (Dynamic Type) per variant without disabling it
    readonly maxFontScale: {
      readonly caption: number
      readonly body: number
      readonly label: number
      readonly title: number
      readonly display: number
    }
  }
  readonly radius: {
    readonly md: number   // Cards and lists
    readonly full: number // Pills and dots: any value past half the height rounds the ends
  }
  readonly size: {
    readonly minTouchTarget: number // Apple HIG 44 pt (Android suggests 48 dp); above the 24 px of WCAG 2.5.8
  }
  readonly opacity: {
    readonly pressed: number
    readonly disabled: number // A control that cannot be used right now
    readonly inactive: number // Usable but not selected, like a pager dot; still 3:1 (palettes.test.ts)
  }
}

export type ThemeColors = ThemeTokens['colors']
export type ThemeScheme = 'light' | 'dark'

// A palette that replaces the system-driven light/dark colors for the whole app
export type ThemeOverride = {
  readonly scheme: ThemeScheme
  readonly colors: ThemeColors
}

const sharedTokens = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 64,
  },
  typography: {
    family: {
      regular: 'Bricolage-Regular',
      medium: 'Bricolage-Medium',
      bold: 'Bricolage-Bold',
      display: 'Bricolage-Display',
    },
    size: {
      caption: 13,
      body: 16,
      label: 18,
      title: 24,
      display: 84,
    },
    kerning: {
      tight: -1,
      standard: -0.4,
      open: 0,
    },
    // The hero temperature already fills the width at 1x; every other text may double
    maxFontScale: {
      caption: 2,
      body: 2,
      label: 2,
      title: 2,
      display: 1.2,
    },
  },
  radius: {
    md: 16,
    full: 999,
  },
  size: {
    minTouchTarget: 44,
  },
  opacity: {
    pressed: 0.6,
    disabled: 0.4,
    inactive: 0.7,
  },
} as const

export const DefaultLightTheme: ThemeTokens = {
  ...sharedTokens,
  colors: {
    background: '#ECEFF1',    // Material Blue Grey 50
    surface: '#FFFFFF',
    text: '#10141D',          // Deep near-black blue
    textMuted: '#546E7A',
    tint: '#37474F',          // Deep slate for actions
    iconDefault: '#90A4AE',
    border: '#CFD8DC',
    statusBar: 'dark',
  },
} as const

export const DefaultDarkTheme: ThemeTokens = {
  ...sharedTokens,
  colors: {
    background: '#0A0C10',    // "Space black"
    surface: '#161B22',       // Deep bluish surface
    text: '#F0F6FC',          // Milky white (softer on the eyes)
    textMuted: '#8B949E',
    tint: '#58A6FF',          // Tech accent
    iconDefault: '#484F58',
    border: '#30363D',
    statusBar: 'light',
  },
} as const

// Spacing is the same in every theme: read it here when a component needs nothing else
// from the theme, so it does not subscribe to theme changes
export const spacingTokens: ThemeTokens['spacing'] = sharedTokens.spacing

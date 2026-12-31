import { StyleSheet } from 'react-native'
import { type ThemeTokens } from '@/core/theme'

export function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    pager: {
      flex: 1,
    },
    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
    },
    // No flex here: inside the horizontal scroll content flex would grow the page to an
    // unbounded width. The size comes from the pager (window width x measured height).
    page: {
      justifyContent: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    temperature: {
      alignSelf: 'flex-start',
    },
    details: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: theme.spacing.md,
    },
    detailItem: {
      flex: 1,
      alignItems: 'center',
    },
    centeredText: {
      textAlign: 'center',
    },
    retryButton: {
      borderColor: theme.colors.tint,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: theme.spacing.lg,
    },
    indicator: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    forecastContent: {
      flexGrow: 1,
    },
    forecastList: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: theme.spacing.md,
      overflow: 'hidden',
    },
    // No fixed height: rows grow with the system font scale
    forecastRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    // Two lines at large font sizes: day and temperatures, then icon and rain
    forecastRowStacked: {
      flexDirection: 'column',
    },
    forecastRowDivider: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    forecastDay: {
      flex: 1,
    },
    // Fixed-width column from columnWidth, so values line up on the right
    forecastNumber: {
      textAlign: 'right',
    },
    dot: {
      height: theme.spacing.sm,
      borderRadius: theme.spacing.xs,
      backgroundColor: theme.colors.tint,
    },
  })
}

export type WeatherStyles = ReturnType<typeof createStyles>

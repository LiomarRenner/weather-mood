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
    // At least the page height, so the spacers below can center short content; taller content scrolls
    pageContent: {
      flexGrow: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
    },
    // The page itself has no flex: inside the horizontal scroll content flex would grow it to
    // an unbounded width. Its size comes from the pager (window width x measured height).
    // Free space split 1:2 above and below, so the content sits at the optical center
    // (upper third) instead of the geometric one
    pageSpaceAbove: {
      flex: 1,
    },
    pageSpaceBelow: {
      flex: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    temperature: {
      alignSelf: 'flex-start',
    },
    // Set apart by space and surface, not by a border
    details: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
    },
    detailItem: {
      flex: 1,
      alignItems: 'center',
    },
    // Full column width, centered. Sized to its own text, the value's box measured 70.5 dp for a
    // 70.9 dp line on Android, which wrapped the last letter out of sight ("24 km/h" showed as
    // "24 km/"); a box as wide as the column leaves room to spare
    detailText: {
      alignSelf: 'stretch',
      textAlign: 'center',
    },
    centeredText: {
      textAlign: 'center',
    },
    retryButton: {
      minHeight: theme.size.minTouchTarget,
      justifyContent: 'center',
      borderColor: theme.colors.tint,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: theme.radius.full,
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
      borderRadius: theme.radius.md,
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
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.tint,
    },
  })
}

export type WeatherStyles = ReturnType<typeof createStyles>

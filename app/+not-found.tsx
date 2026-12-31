import { Link, Stack } from 'expo-router'
import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { useThemedStyles, type ThemeTokens } from '@/core/theme'
import { UIPressable } from '@/core/ui/ui-pressable'
import { UIText } from '@/core/ui/ui-text'
import { UIView } from '@/core/ui/ui-view'

export default function NotFoundScreen(): ReactNode {
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <UIView style={styles.container} paddingX="lg" gap="md">
        <UIText variant="title" style={styles.centeredText} accessibilityRole="header">
          This screen doesn’t exist
        </UIText>
        <UIText color="textMuted" style={styles.centeredText}>
          The link may be broken or the page may have moved.
        </UIText>
        {/* asChild hands the press and the link role to UIPressable; replace keeps the 404 off the back stack */}
        <Link href="/" replace asChild>
          <UIPressable style={styles.homeButton} accessibilityLabel="Go to the home screen">
            <UIView paddingX="lg" paddingY="sm">
              <UIText variant="label" color="tint">Go to the home screen</UIText>
            </UIView>
          </UIPressable>
        </Link>
      </UIView>
    </>
  )
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
    },
    centeredText: {
      textAlign: 'center',
    },
    homeButton: {
      minHeight: theme.size.minTouchTarget,
      justifyContent: 'center',
      borderColor: theme.colors.tint,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: theme.radius.full,
    },
  })
}

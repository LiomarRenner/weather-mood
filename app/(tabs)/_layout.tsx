import { Tabs } from 'expo-router'
import type { ReactNode } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet } from 'react-native'
import { useTheme, useThemedStyles, type ThemeTokens } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { UIText } from '@/core/ui/ui-text'

// The bar has a fixed slot per tab: past 1.2x the label ran out of it
const TAB_LABEL_MAX_FONT_SCALE = 1.2

type TabLabelProps = { readonly color: string, readonly children: string }

function TabLabel({ color, children }: TabLabelProps): ReactNode {
  return (
    <UIText variant="caption" weight="medium" numberOfLines={1} maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE} style={{ color }}>
      {children}
    </UIText>
  )
}

export default function TabLayout (): ReactNode {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.tint,
          tabBarInactiveTintColor: colors.iconDefault,
          // No fixed height: the tab bar adds the bottom safe area inset and grows with its label
          tabBarStyle: {
            elevation: 0,
            borderTopWidth: 0,
            backgroundColor: colors.surface,
          },
          tabBarLabel: TabLabel,
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => (
          <UIIcon name="house" color={color === colors.tint ? 'tint' : 'muted'} />
        ) }} />
        <Tabs.Screen name="forecast" options={{ title: 'Forecast', tabBarIcon: ({ color }) => (
          <UIIcon name="cloud-sun" color={color === colors.tint ? 'tint' : 'muted'} />
        ) }} />
      </Tabs>
    </SafeAreaView>
  )
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: {
      flex: 1, 
      backgroundColor: theme.colors.background,
    },
  })
}
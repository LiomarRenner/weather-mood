import { Tabs } from 'expo-router'
import type { ReactNode } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet } from 'react-native'
import { useTheme, useThemedStyles, type ThemeTokens } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'

export default function TabLayout (): ReactNode {
  const { colors, typography } = useTheme()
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
          tabBarLabelStyle: {
            fontSize: typography.size.caption,
            fontFamily: typography.family.medium,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ tabBarLabel: 'Home', tabBarIcon: ({ color }) => (
          <UIIcon name="house" color={color === colors.tint ? 'tint' : 'muted'} />
        ) }} />
        <Tabs.Screen name="forecast" options={{ tabBarLabel: 'Forecast', tabBarIcon: ({ color }) => (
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
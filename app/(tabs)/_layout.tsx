import { Tabs } from 'expo-router'
import type { ReactNode } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Platform, StyleSheet } from 'react-native'
import { tabAccessibilityLabel } from '@/core/navigation/tab-accessibility-label'
import { useTheme, useThemedStyles, type ThemeTokens } from '@/core/theme'
import { UIIcon } from '@/core/ui/ui-icon'
import { type UIIconName } from '@/core/ui/ui-icon/types'
import { UIText } from '@/core/ui/ui-text'

// In tab bar order: the VoiceOver position comes from the index
const TABS = [
  { name: 'index', title: 'Home', icon: 'house' },
  { name: 'forecast', title: 'Forecast', icon: 'cloud-sun' },
] as const satisfies readonly { name: string, title: string, icon: UIIconName }[]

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
          // A tab out of focus stops re-rendering (theme and city changes) until it is shown again
          freezeOnBlur: true,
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
        {TABS.map(function (tab, index) {
          const accessibilityLabel = tabAccessibilityLabel({ title: tab.title, index, count: TABS.length }, Platform.OS)
          return (
            <Tabs.Screen
              key={tab.name}
              name={tab.name}
              options={{
                title: tab.title,
                ...(accessibilityLabel === undefined ? {} : { tabBarAccessibilityLabel: accessibilityLabel }),
                tabBarIcon: ({ color }) => <UIIcon name={tab.icon} color={color === colors.tint ? 'tint' : 'muted'} />,
              }}
            />
          )
        })}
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
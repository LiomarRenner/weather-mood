import { type PlatformOSType } from 'react-native'

// What VoiceOver reads for a tab. React Navigation builds "Home, tab, 1 of 2" on iOS only while
// the label is a string; a custom label component drops it, so the tab bar passes this instead.
// Android keeps undefined: TalkBack reads the label and the tab role on its own.
export type TabPosition = {
  readonly title: string
  readonly index: number
  readonly count: number
}

export function tabAccessibilityLabel({ title, index, count }: TabPosition, os: PlatformOSType): string | undefined {
  return os === 'ios' ? `${title}, tab, ${index + 1} of ${count}` : undefined
}

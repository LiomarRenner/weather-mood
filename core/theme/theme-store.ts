import { create } from 'zustand'
import { type ThemeOverride } from './tokens'

type ThemeStoreState = {
  readonly override: ThemeOverride | null
  readonly setOverride: (override: ThemeOverride | null) => void
}

// Plain zustand store (no React Context): components subscribe through atomic selectors
export const useThemeStore = create<ThemeStoreState>()(function (set) {
  return {
    override: null,
    setOverride(override) {
      set({ override })
    },
  }
})

function selectOverride(state: ThemeStoreState): ThemeOverride | null {
  return state.override
}

function selectNothing(): null {
  return null
}

// With enabled false the selector always returns null, so the caller never re-renders
// on an override change (a palette scope draws with its own palette instead)
export function useThemeOverride(enabled = true): ThemeOverride | null {
  return useThemeStore(enabled ? selectOverride : selectNothing)
}

// Imperative entry point for features that drive the theme (null restores the system theme)
export function setThemeOverride(override: ThemeOverride | null): void {
  useThemeStore.getState().setOverride(override)
}

import { createContext, useContext, type ReactNode } from 'react'
import { type ThemeOverride } from './tokens'

// A subtree that draws with its own palette instead of the global theme. Components inside
// read the scoped palette and stop subscribing to the global override, so a global theme
// change does not re-render them (each pager page keeps its own city's colors).
const PaletteScopeContext = createContext<ThemeOverride | null>(null)

type PaletteScopeProps = {
  readonly palette: ThemeOverride
  readonly children: ReactNode
}

export function PaletteScope({ palette, children }: PaletteScopeProps): ReactNode {
  return <PaletteScopeContext value={palette}>{children}</PaletteScopeContext>
}

export function usePaletteScope(): ThemeOverride | null {
  return useContext(PaletteScopeContext)
}

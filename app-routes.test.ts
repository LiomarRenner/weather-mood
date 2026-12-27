import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Lives outside app/ because Expo Router turns every file in app/ into a route
const APP_DIR = fileURLToPath(new URL('./app', import.meta.url).href)

function rootLayout(): string {
  // Comments are stripped so a commented-out screen is not read as a real one
  return readFileSync(join(APP_DIR, '_layout.tsx'), 'utf8').replaceAll(/\{?\/\*[\s\S]*?\*\/\}?|\/\/.*$/gm, '')
}

function rootStackScreens(layout: string): readonly string[] {
  return [...layout.matchAll(/<Stack\.Screen\b[^>]*?\bname=["']([^"']+)["']/g)].map(function (match) {
    return match[1] ?? ''
  })
}

const ROUTE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'] as const

function hasRouteFile(basePath: string): boolean {
  return ROUTE_EXTENSIONS.some(function (extension) {
    return existsSync(`${basePath}${extension}`)
  })
}

// A screen is a route file, or a group directory with a layout or an index
function routeExists(name: string): boolean {
  const path = join(APP_DIR, name)
  return hasRouteFile(path) || hasRouteFile(join(path, '_layout')) || hasRouteFile(join(path, 'index'))
}

describe('root stack', () => {
  const layout = rootLayout()
  const screens = rootStackScreens(layout)

  it('registers the tab group', () => {
    expect(screens).toContain('(tabs)')
  })

  it('reads the name of every screen in the layout', () => {
    expect(screens).toHaveLength(layout.match(/<Stack\.Screen\b/g)?.length ?? 0)
  })

  it.each(screens)('has a route file for the screen %s', (name) => {
    expect(routeExists(name)).toBe(true)
  })

  it('keeps a not-found screen for unknown links', () => {
    expect(existsSync(join(APP_DIR, '+not-found.tsx'))).toBe(true)
  })
})

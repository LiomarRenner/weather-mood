import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Source-level check: the registry imports phosphor-react-native, which needs the React Native runtime
const ROOT = fileURLToPath(new URL('../../..', import.meta.url).href)
const REGISTRY = join(ROOT, 'core/ui/ui-icon/types.ts')
const SOURCE_DIRS = ['app', 'core', 'modules'] as const

function registeredIconNames(): readonly string[] {
  const source = readFileSync(REGISTRY, 'utf8')
  const block = /const ICONS = \{([\s\S]*?)\} as const/.exec(source)?.[1] ?? ''
  return [...block.matchAll(/'([a-z-]+)':/g)].map(function (match) {
    return match[1] ?? ''
  })
}

function appSources(): readonly string[] {
  return SOURCE_DIRS.flatMap(function (directory) {
    return readdirSync(join(ROOT, directory), { recursive: true, encoding: 'utf8' })
      .filter(function (file) {
        return /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)
      })
      .map(function (file) {
        return join(ROOT, directory, file)
      })
      .filter(function (path) {
        return path !== REGISTRY
      })
      .map(function (path) {
        return readFileSync(path, 'utf8')
      })
  })
}

describe('icon registry', () => {
  const names = registeredIconNames()
  const sources = appSources()

  it('parses the registry', () => {
    expect(names.length).toBeGreaterThan(0)
    expect(relative(ROOT, REGISTRY)).toBe('core/ui/ui-icon/types.ts')
  })

  it.each(names)('uses the registered icon %s somewhere in the app', (name) => {
    const used = sources.some(function (source) {
      return source.includes(`'${name}'`) || source.includes(`"${name}"`)
    })

    expect(used).toBe(true)
  })
})

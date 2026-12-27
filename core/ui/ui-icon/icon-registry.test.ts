import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Source-level check: the registry imports phosphor-react-native, which needs the React Native runtime
const ROOT = fileURLToPath(new URL('../../..', import.meta.url).href)
const REGISTRY = join(ROOT, 'core/ui/ui-icon/types.ts')
const SOURCE_DIRS = ['app', 'core', 'modules'] as const

function registryBlock(): string {
  const source = readFileSync(REGISTRY, 'utf8')
  return /const ICONS = \{([\s\S]*?)\} as const/.exec(source)?.[1] ?? ''
}

function registeredIconNames(block: string): readonly string[] {
  return [...block.matchAll(/^\s*['"]?([\w-]+)['"]?\s*:/gm)].map(function (match) {
    return match[1] ?? ''
  })
}

function isIconUsed(name: string, source: string): boolean {
  const literal = `['"]${name}['"]`

  // A UIIcon prop (name="sun", icon="drop") or a value in a typed UIIconName mapping
  if (new RegExp(`\\b(?:name|icon)=${literal}`).test(source)) return true
  return source.includes('UIIconName') && new RegExp(`:\\s*${literal}`).test(source)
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
  const block = registryBlock()
  const names = registeredIconNames(block)
  const sources = appSources()

  it('parses every entry of the registry', () => {
    expect(relative(ROOT, REGISTRY)).toBe('core/ui/ui-icon/types.ts')
    expect(names.length).toBeGreaterThan(0)
    expect(names).toHaveLength(block.match(/:\s*\w+Icon\b/g)?.length ?? 0)
  })

  it.each(names)('uses the registered icon %s somewhere in the app', (name) => {
    const used = sources.some(function (source) {
      return isIconUsed(name, source)
    })

    expect(used).toBe(true)
  })
})

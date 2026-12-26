import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { describe, expect, it } from 'vitest'

// The view-model pulls in React Native, which the node test environment cannot load,
// so its public names are checked against the source text instead.
function readModuleFile(path: string): string {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
}

const DECLARED_EXPORT = /^export\s+(?:default\s+)?(?:async\s+)?(?:function|type|interface|enum|class|const|let)\s+(\w+)/gm
const EXPORT_LIST = /^export\s*(?:type\s*)?\{([^}]*)\}/gm

function exportedNames(source: string): string[] {
  const declared = [...source.matchAll(DECLARED_EXPORT)].map(match => match[1])
  const listed = [...source.matchAll(EXPORT_LIST)].flatMap(function (match) {
    return (match[1] ?? '').split(',').map(entry => entry.trim().split(/\s+as\s+/).pop())
  })
  return [...declared, ...listed].filter((name): name is string => Boolean(name))
}

describe('view-model names', function () {
  const names = exportedNames(readModuleFile('./view-model.ts'))

  it('exports the screen and pager view-models under their view-model names', function () {
    expect(names).toEqual(expect.arrayContaining([
      'WeatherViewModel',
      'useWeatherViewModel',
      'PagerViewModel',
      'usePagerViewModel',
    ]))
  })

  it('keeps none of the previous names, in any export form', function () {
    expect(names.filter(name => /conduct/i.test(name))).toEqual([])
  })

  it('wires the screen and the pager to the renamed hooks', function () {
    expect(readModuleFile('./weather.tsx')).toMatch(/=\s*useWeatherViewModel\(\)/)
    expect(readModuleFile('./components/weather-pager.tsx')).toMatch(/=\s*usePagerViewModel\(pages\)/)
  })
})

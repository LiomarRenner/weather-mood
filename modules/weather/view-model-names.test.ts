import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { describe, expect, it } from 'vitest'

// The view-model pulls in React Native, which the node test environment cannot load,
// so its public names are checked against the source text instead.
function readModuleFile(path: string): string {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
}

function exportedNames(source: string): string[] {
  return [...source.matchAll(/^export (?:function|type|const) (\w+)/gm)].map(match => match[1] ?? '')
}

describe('view-model names', function () {
  it('exports the screen and pager hooks under their view-model names only', function () {
    expect(exportedNames(readModuleFile('./view-model.ts'))).toEqual([
      'WeatherPage',
      'WeatherViewModel',
      'useWeatherViewModel',
      'PagerViewModel',
      'usePagerViewModel',
      'useUnitToggle',
    ])
  })

  it('wires the screen and the pager to the renamed hooks', function () {
    expect(readModuleFile('./weather.tsx')).toContain('useWeatherViewModel()')
    expect(readModuleFile('./components/weather-pager.tsx')).toContain('usePagerViewModel(pages)')
  })
})

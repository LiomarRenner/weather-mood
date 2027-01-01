# weather-mood

A weather app built as a playground for a hand-crafted mobile design system.

> **Status: work in progress.** The current focus is the design system (tokens, typography, theming) and the architecture around it. Weather data comes live from [Open-Meteo](https://open-meteo.com/) (no API key needed).

## Weather screen

The home tab shows the current weather for five cities. Swipe horizontally to move between them. The table lists the condition of each city in the mock data, which covers every palette:

| City | Condition | Theme |
|---|---|---|
| Fortaleza | clear | light, warm amber |
| São Paulo | cloudy | light, slate |
| London | rain | dark, deep blue |
| Reykjavik | snow | light, icy cyan |
| Tokyo | storm | dark, violet |

- Each page shows the city, condition, temperature, a short mood line ("Bright and warm") and a detail row with feels like, humidity and wind.
- The condition of the current city themes the **whole app**, tab bar included, and overrides the system light/dark setting. Every palette is unit-tested against WCAG AA contrast.
- While swiping, the background blends between palettes on the UI thread (Reanimated) and the page dots follow the same scroll offset; the app theme switches when the page settles.
- Tap the temperature to switch between °C + km/h and °F + mph.
- The selected city, unit and last condition persist with MMKV, so the app reopens on the same city and theme. First launch starts on Fortaleza.
- Data comes from the Open-Meteo `WeatherService` (`createOpenMeteoWeatherService`): one request per city brings the current reading and a 7-day daily forecast. Network errors, timeouts, 429 and 5xx get up to 3 tries with jittered exponential backoff; a `Retry-After` of up to 10 s is honored, and a longer one fails the load at once. Each try times out after 6 s, and one city's tries share a 20 s budget. Every response is validated with zod before it reaches the domain mapping in `commands.ts`.
- The mock service (`createMockWeatherService`) returns the same response shape from fixed data. Use it in [`modules/weather/service/index.ts`](modules/weather/service/index.ts) to work offline, or with `{ shouldFail: true }` to see the error and retry states.

## Forecast screen

The Forecast tab lists the next 7 days of the city selected on the home tab: day, condition icon, chance of rain, low and high temperature. It uses the same palette and unit as the home tab, reads each day as one sentence to screen readers, and has loading, error (with retry) and empty states.

## Stack

- React Native 0.81 (New Architecture) + Expo 54
- Expo Router (file-based navigation)
- TypeScript in strict mode
- Phosphor icons via `react-native-svg`
- zustand (atomic selectors) + `react-native-mmkv` for persisted state
- FlashList v2 + Reanimated 4 for the paging and animations
- Bricolage Grotesque typeface (4 static instances, SIL Open Font License 1.1)

## Design system

- **Semantic tokens** for colors, spacing and typography, typed as `readonly` ([`core/theme/tokens.ts`](core/theme/tokens.ts))
- **Light and dark themes** following the system color scheme, overridable app-wide (the weather palettes use this)
- **Palette scopes:** the frame (background, tab bar, page dots, status bar) follows the global theme; each home page draws inside a `PaletteScope` with its own city's palette, so a page never re-renders when the global theme changes ([`core/theme/palette-scope.tsx`](core/theme/palette-scope.tsx))
- **No magic numbers:** every size, spacing and color comes from a token, enforced by ESLint
- **Weight through font family**, never `fontWeight` — each Bricolage Grotesque instance is its own family token
- **`UIIcon`:** a single icon registry with token-based sizes and colors ([`core/ui/ui-icon`](core/ui/ui-icon))

## Project structure

```
app/        Routes (Expo Router)
core/       Cross-cutting building blocks: theme, UI primitives
modules/    Feature modules (weather)
```

Each feature module splits its concerns into `state`, `actions` (side effects), `commands` (pure business logic) and a `view-model` that wires them to the screen.

## Getting started

The app runs on iOS and Android only; there is no web target. It uses native modules (MMKV), so it runs as a **development build**. Expo Go is no longer supported.

```sh
npm install
npm run ios        # expo run:ios — builds and installs the dev client (or: npm run android)
npm start          # afterwards: start the dev server for the installed build
```

The first native build takes a while; later runs only need `npm start`. Rebuild with `npm run ios` / `npm run android` whenever native dependencies change. The app id is `com.weathermood` on both platforms.

## Quality checks

```sh
npm run lint       # ESLint with the project's strict rule set
npm run typecheck  # tsc --noEmit
npm test           # Vitest, pure functions only
```

All three run on every pull request via GitHub Actions.

## License

Released under the MIT License. See [LICENSE](LICENSE).

Typeface: Bricolage Grotesque, SIL Open Font License 1.1. See [assets/fonts/OFL.txt](assets/fonts/OFL.txt).

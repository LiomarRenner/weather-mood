// view-model.ts: the weather module's view-models (screen and pager). They read the store
// slices, call the actions and commands, and hand weather.tsx and its components
// ready-to-render data and callbacks, so those stay free of logic.
// Beyond classic MVVM, the pager view-model also drives scroll-linked animations on the UI thread.
import { type FlashListRef } from '@shopify/flash-list'
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import {
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { type RequestStatus } from '@/core/types/request-status'
import { loadWeather, settleOnCity, toggleUnit } from './actions'
import { CITIES } from './cities'
import { pageIndexForOffset, pagerAlignmentOffset, resolveConditionTheme } from './commands'
import { useForecastByCity, useSelectedCityId, useUnitSystem, useWeatherByCity, useWeatherStatus } from './state'
import { type City, type CurrentWeather, type DailyForecast, type UnitSystem } from './types'

export type WeatherPage = {
  readonly city: City
  readonly weather: CurrentWeather
}

export type WeatherViewModel = {
  readonly status: RequestStatus
  readonly pages: readonly WeatherPage[]
  readonly retry: () => void
}

export function useWeatherViewModel(): WeatherViewModel {
  const status = useWeatherStatus()
  const weatherByCity = useWeatherByCity()

  useEffect(function () {
    void loadWeather()
  }, [])

  const pages = useMemo(function () {
    return CITIES.flatMap(function (city) {
      const weather = weatherByCity[city.id]
      return weather ? [{ city, weather }] : []
    })
  }, [weatherByCity])

  const retry = useCallback(function () {
    void loadWeather()
  }, [])

  return { status, pages, retry }
}

const NO_DAYS: readonly DailyForecast[] = []

export type ForecastViewModel = {
  readonly status: RequestStatus
  readonly cityName: string
  readonly days: readonly DailyForecast[]
  readonly unit: UnitSystem
  readonly retry: () => void
}

// Reads the same store as the home tab. Also loads on mount, for when this tab opens
// first (deep link); loadWeather shares the request if the home tab already started one.
export function useForecastViewModel(): ForecastViewModel {
  const status = useWeatherStatus()
  const forecastByCity = useForecastByCity()
  const selectedCityId = useSelectedCityId()
  const unit = useUnitSystem()
  const hasForecast = Object.keys(forecastByCity).length > 0

  useEffect(function () {
    if (!hasForecast) void loadWeather()
  }, [hasForecast])

  const cityName = CITIES.find(city => city.id === selectedCityId)?.name ?? ''
  const days = forecastByCity[selectedCityId] ?? NO_DAYS

  const retry = useCallback(function () {
    void loadWeather()
  }, [])

  return { status, cityName, days, unit, retry }
}

export type PagerViewModel = {
  readonly pageWidth: number
  // Horizontal FlashList sizes its height from the items, so pages need an explicit height
  readonly pageHeight: number
  readonly onListLayout: (event: LayoutChangeEvent) => void
  readonly listRef: RefObject<FlashListRef<WeatherPage> | null>
  readonly initialIndex: number
  readonly scrollX: SharedValue<number>
  readonly scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  readonly backgroundStyle: { readonly backgroundColor: string | undefined }
  readonly onScrollBeginDrag: () => void
  readonly onMomentumScrollEnd: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
}

export function usePagerViewModel(pages: readonly WeatherPage[]): PagerViewModel {
  const { width: pageWidth } = useWindowDimensions()
  const selectedCityId = useSelectedCityId()
  const [pageHeight, setPageHeight] = useState(0)

  const onListLayout = useCallback(function (event: LayoutChangeEvent) {
    setPageHeight(event.nativeEvent.layout.height)
  }, [])

  const listRef = useRef<FlashListRef<WeatherPage>>(null)
  // A drag in progress owns the position; alignment waits until it settles
  const isDraggingRef = useRef(false)

  // First position of the list; later changes go through the alignment effect below
  const [initialIndex] = useState(function () {
    return Math.max(pages.findIndex(page => page.city.id === selectedCityId), 0)
  })

  const scrollX = useSharedValue(initialIndex * pageWidth)

  // Runs on the UI thread for every scroll frame
  const scrollHandler = useAnimatedScrollHandler({
    onScroll(event) {
      scrollX.value = event.contentOffset.x
    },
  })

  const { inputRange, backgrounds } = useMemo(function () {
    return {
      inputRange: pages.map((_, index) => index * pageWidth),
      backgrounds: pages.map(page => resolveConditionTheme(page.weather.condition).colors.background),
    }
  }, [pages, pageWidth])

  // Interpolates between neighbouring palettes while dragging
  const backgroundStyle = useAnimatedStyle(function () {
    // interpolateColor needs at least two stops
    const backgroundColor = inputRange.length > 1
      ? interpolateColor(scrollX.value, inputRange, backgrounds)
      : backgrounds[0]
    return { backgroundColor }
  })

  // Keeps the selected city on screen when the page width changes (rotation) or its page
  // loads late or moves because an earlier city loaded. scrollX follows, so the
  // background and the page dots match the page on screen.
  useEffect(function () {
    const list = listRef.current
    if (!list || isDraggingRef.current) return
    const offset = pagerAlignmentOffset({
      pageCityIds: pages.map(page => page.city.id),
      selectedCityId,
      pageWidth,
      currentOffset: scrollX.value,
    })
    if (offset === null) return
    list.scrollToOffset({ offset, animated: false })
    scrollX.value = offset
  }, [pages, pageWidth, pageHeight, selectedCityId, scrollX])

  const onScrollBeginDrag = useCallback(function () {
    isDraggingRef.current = true
  }, [])

  // The global theme only switches once the page has settled
  const onMomentumScrollEnd = useCallback(function (event: NativeSyntheticEvent<NativeScrollEvent>) {
    isDraggingRef.current = false
    const index = pageIndexForOffset(event.nativeEvent.contentOffset.x, pageWidth, pages.length)
    const page = pages[index]
    if (page) settleOnCity(page.city.id)
  }, [pages, pageWidth])

  return {
    pageWidth,
    pageHeight,
    onListLayout,
    listRef,
    initialIndex,
    scrollX,
    scrollHandler,
    backgroundStyle,
    onScrollBeginDrag,
    onMomentumScrollEnd,
  }
}

export function useUnitToggle(): () => void {
  return useCallback(function () {
    toggleUnit()
  }, [])
}

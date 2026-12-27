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
import { type City, type CityId, type CurrentWeather, type DailyForecast, type UnitSystem } from './types'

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
  readonly onScrollEndDrag: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
  readonly onMomentumScrollBegin: () => void
  readonly onMomentumScrollEnd: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
  readonly onContentSizeChange: () => void
}

export function usePagerViewModel(pages: readonly WeatherPage[]): PagerViewModel {
  const { width: windowWidth } = useWindowDimensions()
  const selectedCityId = useSelectedCityId()
  const [listSize, setListSize] = useState({ width: 0, height: 0 })
  // Paging snaps to the list's own width, which can be narrower than the window
  // (split screen, insets); the window width only stands in until the list is measured
  const pageWidth = listSize.width > 0 ? listSize.width : windowWidth
  const pageHeight = listSize.height

  const onListLayout = useCallback(function (event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout
    setListSize({ width, height })
  }, [])

  const listRef = useRef<FlashListRef<WeatherPage>>(null)
  // The user's finger and the deceleration after it own the position; alignment waits.
  // Kept apart so a release without momentum still clears the touch.
  const isTouchingRef = useRef(false)
  const isDeceleratingRef = useRef(false)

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

  // The first measurement replaces the window width that scrollX started from; an unmounted
  // list (height back to 0) ends any gesture it was tracking
  const hasMeasuredRef = useRef(false)
  useEffect(function () {
    if (listSize.height === 0) {
      isTouchingRef.current = false
      isDeceleratingRef.current = false
    }
    if (listSize.width > 0 && !hasMeasuredRef.current) {
      hasMeasuredRef.current = true
      scrollX.value = initialIndex * listSize.width
    }
  }, [listSize, initialIndex, scrollX])

  // Keeps the selected city on screen when the page width changes (rotation, split screen)
  // or its page loads late or moves because an earlier city loaded. The scroll handler
  // updates scrollX from the real offset, so a scroll the native list clamps is retried
  // on the next content size change instead of being taken as done.
  const align = useCallback(function (cityId: CityId) {
    const list = listRef.current
    if (!list || isTouchingRef.current || isDeceleratingRef.current) return
    const offset = pagerAlignmentOffset({
      pageCityIds: pages.map(page => page.city.id),
      selectedCityId: cityId,
      pageWidth,
      currentOffset: scrollX.value,
    })
    if (offset !== null) list.scrollToOffset({ offset, animated: false })
  }, [pages, pageWidth, scrollX])

  useEffect(function () {
    align(selectedCityId)
  }, [align, selectedCityId, pageHeight])

  // Runs once the list has laid out new pages or a new width
  const onContentSizeChange = useCallback(function () {
    align(selectedCityId)
  }, [align, selectedCityId])

  const onScrollBeginDrag = useCallback(function () {
    isTouchingRef.current = true
  }, [])

  // The global theme only switches once the page has settled. Alignment runs again here,
  // because a change skipped during the swipe would otherwise wait for the next one.
  const settleAt = useCallback(function (offset: number) {
    const page = pages[pageIndexForOffset(offset, pageWidth, pages.length)]
    if (!page) return
    settleOnCity(page.city.id)
    align(page.city.id)
  }, [pages, pageWidth, align])

  // A release with velocity hands over to the deceleration, which clears the touch when it
  // starts; a release at rest gets no momentum events, so it settles here
  const onScrollEndDrag = useCallback(function (event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (event.nativeEvent.velocity?.x) return
    isTouchingRef.current = false
    settleAt(event.nativeEvent.contentOffset.x)
  }, [settleAt])

  const onMomentumScrollBegin = useCallback(function () {
    isTouchingRef.current = false
    isDeceleratingRef.current = true
  }, [])

  const onMomentumScrollEnd = useCallback(function (event: NativeSyntheticEvent<NativeScrollEvent>) {
    isTouchingRef.current = false
    isDeceleratingRef.current = false
    settleAt(event.nativeEvent.contentOffset.x)
  }, [settleAt])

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
    onScrollEndDrag,
    onMomentumScrollBegin,
    onMomentumScrollEnd,
    onContentSizeChange,
  }
}

export function useUnitToggle(): () => void {
  return useCallback(function () {
    toggleUnit()
  }, [])
}

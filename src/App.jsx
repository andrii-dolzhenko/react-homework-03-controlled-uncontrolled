import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './App.css'
import { AtmosHeader } from './components/AtmosHeader'
import { ControlledCitySearchForm } from './components/ControlledCitySearchForm'
import { HeroBackgroundVideo } from './components/HeroBackgroundVideo'
import { WeatherDashboard } from './components/WeatherDashboard'
import { DEFAULT_LOCATION } from './data/defaultLocation'
import { fetchWeather } from './services/openMeteoApi'
import { formatWeatherData } from './utils/formatWeatherData'

function Footer() {
  return (
    <footer className="app-footer">
      <p>© 2026 Andrii Dolzhenko. All Rights Reserved.</p>
      <span>
        <a
          href="https://www.vecteezy.com/video/34968452-abstract-background-traveling-through-star-fields-in-space-star-burst-light"
          target="_blank"
          rel="noreferrer"
        >
          Star-field footage by Patchakorn Phomin via Vecteezy.com
        </a>
        {' · '}
        <a
          href="https://pixabay.com/videos/flowers-meadow-field-sky-clouds-68323/"
          target="_blank"
          rel="noreferrer"
        >
          Meadow footage by ChristianBodhi via Pixabay
        </a>
      </span>
    </footer>
  )
}

function SearchRequestError({ onRetry, onBack }) {
  return (
    <div className="search-request-error" role="alert">
      <strong>We couldn’t load the weather.</strong>
      <span>Check your connection and try again.</span>
      <div>
        <button className="button button--light" type="button" onClick={onRetry}>Retry</button>
        <button className="button button--ghost-light" type="button" onClick={onBack}>Back</button>
      </div>
    </div>
  )
}

function HomeScene({
  screen,
  weatherStatus,
  isSubmitting,
  initialQuery,
  currentLocation,
  searchResetSignal,
  onFocusSearch,
  onSearch,
  onBack,
  onHome,
  onRetry,
}) {
  const isNight = screen === 'search'
  const sceneRef = useRef(null)
  const mainRef = useRef(null)
  const focusRef = useRef(null)
  const homeStatusMessage = !isNight && weatherStatus === 'loading'
    ? 'Loading live weather…'
    : !isNight && weatherStatus === 'error'
      ? 'Live weather is temporarily unavailable. Search a city to retry.'
      : ''

  useLayoutEffect(() => {
    const scene = sceneRef.current
    const main = mainRef.current
    const focus = focusRef.current
    if (!scene || !main || !focus) return undefined

    let transitionRestoreFrame = 0
    let initialLayoutFrame = 0
    let previousSearchShift = null

    function updateSearchTarget({ keepTransition = false } = {}) {
      const viewport = window.visualViewport
      const viewportCenter = viewport
        ? viewport.offsetTop + viewport.height / 2
        : window.innerHeight / 2
      const mainTop = main.getBoundingClientRect().top
      const searchAnchor = mainTop + focus.offsetTop
      const nextSearchShift = viewportCenter - searchAnchor

      if (
        previousSearchShift !== null &&
        Math.abs(nextSearchShift - previousSearchShift) < 0.01
      ) return

      previousSearchShift = nextSearchShift

      if (!keepTransition) scene.classList.add('home-scene--viewport-sync')
      focus.style.setProperty('--stars-search-shift', `${nextSearchShift}px`)

      if (!keepTransition) {
        window.cancelAnimationFrame(transitionRestoreFrame)
        void focus.offsetWidth
        transitionRestoreFrame = window.requestAnimationFrame(() => {
          scene.classList.remove('home-scene--viewport-sync')
        })
      }
    }

    updateSearchTarget({ keepTransition: true })
    initialLayoutFrame = window.requestAnimationFrame(() => updateSearchTarget())
    const syncSearchTarget = () => updateSearchTarget()
    const viewport = window.visualViewport
    const layoutObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(syncSearchTarget)

    window.addEventListener('resize', syncSearchTarget)
    viewport?.addEventListener('resize', syncSearchTarget)
    viewport?.addEventListener('scroll', syncSearchTarget)
    layoutObserver?.observe(main)

    return () => {
      window.cancelAnimationFrame(initialLayoutFrame)
      window.cancelAnimationFrame(transitionRestoreFrame)
      window.removeEventListener('resize', syncSearchTarget)
      viewport?.removeEventListener('resize', syncSearchTarget)
      viewport?.removeEventListener('scroll', syncSearchTarget)
      layoutObserver?.disconnect()
    }
  }, [])

  return (
    <div ref={sceneRef} className={`home-scene${isNight ? ' home-scene--night' : ''}`}>
      <HeroBackgroundVideo isNight={isNight} />

      <div className="home-shell">
        <AtmosHeader showHome={isNight} onHome={onHome} inverse />
        <main ref={mainRef} className="home-main">
          <div ref={focusRef} className="home-focus">
            <div className="home-copy-slot">
              <div className="home-copy">
                <div className="section-kicker section-kicker--light">LIVE WEATHER · CITY INSIGHTS</div>
                <h1>Read the atmosphere.</h1>
                <p>Search any city to explore current conditions, forecast and local context.</p>
              </div>
            </div>

            <div className="home-search-wrap">
              <div className="home-search-row city-search-layout">
                <div className="search-back-slot city-search-layout__back">
                </div>
                <div className="city-search-layout__main">
                  <ControlledCitySearchForm
                    initialQuery={initialQuery}
                    currentLocation={currentLocation}
                    resetSignal={searchResetSignal}
                    onSearch={onSearch}
                    onFocus={onFocusSearch}
                    onBack={onBack}
                    isSubmitting={isSubmitting}
                    isActive={isNight}
                  />
                </div>
              </div>
              <div className="home-data-status-slot" role="status" aria-live="polite" aria-atomic="true">
                {homeStatusMessage && (
                  <div className={`home-data-status${weatherStatus === 'error' ? ' home-data-status--error' : ''}`}>
                    {homeStatusMessage}
                  </div>
                )}
              </div>
              {weatherStatus === 'error' && isNight && <SearchRequestError onRetry={onRetry} onBack={onBack} />}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function App() {
  const [screen, setScreen] = useState('home')
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION)
  const [requestLocation, setRequestLocation] = useState(DEFAULT_LOCATION)
  const [weatherData, setWeatherData] = useState(null)
  const [weatherStatus, setWeatherStatus] = useState('idle')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [searchOrigin, setSearchOrigin] = useState('home')
  const [searchResetSignal, setSearchResetSignal] = useState(0)
  const [latestObservation, setLatestObservation] = useState(null)
  const weatherControllerRef = useRef(null)
  const pendingDashboardRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    weatherControllerRef.current = controller

    async function loadWeather() {
      setWeatherStatus('loading')
      try {
        const response = await fetchWeather(requestLocation, controller.signal)
        if (controller.signal.aborted) return
        setSelectedLocation(requestLocation)
        setWeatherData(formatWeatherData(response))
        setWeatherStatus('success')
        if (pendingDashboardRef.current) {
          pendingDashboardRef.current = false
          setIsSubmitting(false)
          setScreen('dashboard')
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          pendingDashboardRef.current = false
          setIsSubmitting(false)
          setWeatherStatus('error')
        }
      }
    }

    loadWeather()
    return () => controller.abort()
  }, [requestLocation, retryCount])

  function handleSearch(location) {
    const isDisplayedLocation =
      selectedLocation.latitude === location.latitude &&
      selectedLocation.longitude === location.longitude
    const isCurrentRequest =
      requestLocation.latitude === location.latitude &&
      requestLocation.longitude === location.longitude

    setScreen('search')
    setIsSubmitting(true)
    pendingDashboardRef.current = true

    if (isDisplayedLocation && weatherData) {
      setScreen('dashboard')
      setIsSubmitting(false)
      pendingDashboardRef.current = false
      setWeatherStatus('success')
      return
    }

    if (isCurrentRequest) {
      setRetryCount((count) => count + 1)
      return
    }

    setRequestLocation(location)
  }

  function handleHome() {
    weatherControllerRef.current?.abort()
    pendingDashboardRef.current = false
    setIsSubmitting(false)
    setSearchOrigin('home')
    setSearchResetSignal((signal) => signal + 1)
    setWeatherStatus(weatherData ? 'success' : 'idle')
    setScreen('home')
  }

  function handleFocusSearch() {
    if (screen === 'home') {
      setSearchOrigin('home')
      setScreen('search')
    }
  }

  function handleOpenDashboardSearch() {
    setSearchOrigin('dashboard')
    setScreen('search')
  }

  function handleBack() {
    weatherControllerRef.current?.abort()
    pendingDashboardRef.current = false
    setIsSubmitting(false)
    setWeatherStatus(weatherData ? 'success' : 'idle')
    setScreen(searchOrigin === 'dashboard' && weatherData ? 'dashboard' : 'home')
  }

  function handleRetry() {
    pendingDashboardRef.current = true
    setIsSubmitting(true)
    setRetryCount((count) => count + 1)
  }

  function handleResetObservation() {
    setLatestObservation(null)
  }

  if (screen === 'dashboard' && weatherData) {
    return (
      <>
        <WeatherDashboard
          location={selectedLocation}
          weather={weatherData}
          latestObservation={latestObservation}
          onHome={handleHome}
          onSearchFocus={handleOpenDashboardSearch}
          onSaveObservation={setLatestObservation}
          onResetObservation={handleResetObservation}
        />
        <Footer />
      </>
    )
  }

  return (
    <HomeScene
      screen={screen}
      weatherStatus={weatherStatus}
      isSubmitting={isSubmitting}
      initialQuery={screen === 'search' && searchOrigin === 'dashboard' ? selectedLocation.name : ''}
      currentLocation={selectedLocation}
      searchResetSignal={searchResetSignal}
      onFocusSearch={handleFocusSearch}
      onSearch={handleSearch}
      onBack={handleBack}
      onHome={handleHome}
      onRetry={handleRetry}
    />
  )
}
export default App

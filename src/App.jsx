import React, { useEffect, useRef, useState } from 'react'
import './App.css'
import { Footer } from './components/Footer'
import { HomeScene } from './components/HomeScene'
import { WeatherDashboard } from './components/WeatherDashboard'
import { DEFAULT_LOCATION } from './data/defaultLocation'
import { fetchWeather } from './services/openMeteoApi'
import { formatWeatherData } from './utils/formatWeatherData'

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

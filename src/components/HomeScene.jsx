import React, { useLayoutEffect, useRef } from 'react'
import { AtmosHeader } from './AtmosHeader'
import { ControlledCitySearchForm } from './ControlledCitySearchForm'
import { HeroBackgroundVideo } from './HeroBackgroundVideo'
import { SearchRequestError } from './SearchRequestError'

export function HomeScene({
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

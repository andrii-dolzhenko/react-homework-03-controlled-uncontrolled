import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { DEFAULT_LOCATION } from '../data/defaultLocation'
import { findLocationSuggestions } from '../services/findLocationSuggestions'

const MIN_QUERY_LENGTH = 3
const MAX_QUERY_LENGTH = 80

function getLocationLabel(location) {
  return [location.name, location.admin1, location.country].filter(Boolean).join(', ')
}

function normalizeLocationName(value) {
  return value.trim().normalize('NFKC').toLocaleLowerCase()
}

export function ControlledCitySearchForm({
  onSearch,
  onFocus,
  onBack,
  isSubmitting,
  isActive = true,
  initialQuery = '',
  currentLocation = DEFAULT_LOCATION,
  resetSignal = 0,
}) {
  const [query, setQuery] = useState(initialQuery)
  const [suggestions, setSuggestions] = useState([])
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const [hasExplicitSelection, setHasExplicitSelection] = useState(false)
  const [layoutAlternative, setLayoutAlternative] = useState('')
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listboxRef = useRef(null)
  const optionRefs = useRef([])
  const previousResetSignalRef = useRef(resetSignal)
  const suggestionsTimerRef = useRef(null)
  const suggestionsControllerRef = useRef(null)
  const submitControllerRef = useRef(null)
  const hasCommittedSearchRef = useRef(false)
  const listboxId = useId()
  const errorId = useId()

  useLayoutEffect(() => {
    if (isActive) {
      const input = inputRef.current
      const alreadyFocused = document.activeElement === input
      input?.focus()
      if (!alreadyFocused) input?.select()
    } else {
      submitControllerRef.current?.abort()
      hasCommittedSearchRef.current = false
    }
  }, [isActive])

  useEffect(() => {
    if (previousResetSignalRef.current === resetSignal) return

    previousResetSignalRef.current = resetSignal
    submitControllerRef.current?.abort()
    hasCommittedSearchRef.current = false
    setQuery('')
    setSuggestions([])
    setStatus('idle')
    setError('')
    setActiveIndex(-1)
    setHasExplicitSelection(false)
    setLayoutAlternative('')
  }, [resetSignal])

  useEffect(() => {
    function handleOutsidePointer(event) {
      if (!rootRef.current?.contains(event.target)) {
        setSuggestions([])
        setActiveIndex(-1)
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointer)
    return () => document.removeEventListener('pointerdown', handleOutsidePointer)
  }, [])

  useEffect(() => () => submitControllerRef.current?.abort(), [])

  useEffect(() => {
    const normalizedQuery = query.trim()
    if (!isActive || isSubmitting || hasCommittedSearchRef.current || normalizedQuery.length < MIN_QUERY_LENGTH) {
      return undefined
    }

    const controller = new AbortController()
    suggestionsControllerRef.current = controller
    const timerId = window.setTimeout(async () => {
      suggestionsTimerRef.current = null
      setStatus('loading')
      setError('')
      setLayoutAlternative('')

      try {
        const { results, layoutAlternative: alternative } = await findLocationSuggestions(
          normalizedQuery,
          controller.signal,
        )

        setSuggestions(results)
        setLayoutAlternative(results.length > 0 ? alternative : '')
        setActiveIndex(results.length > 0 ? 0 : -1)
        setHasExplicitSelection(false)
        setStatus(results.length > 0 ? 'success' : 'empty')
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setSuggestions([])
          setStatus('api-error')
          setError("We couldn't load city suggestions. Please try again.")
        }
      }
    }, 350)
    suggestionsTimerRef.current = timerId

    return () => {
      window.clearTimeout(timerId)
      controller.abort()
      if (suggestionsTimerRef.current === timerId) suggestionsTimerRef.current = null
      if (suggestionsControllerRef.current === controller) suggestionsControllerRef.current = null
    }
  }, [isActive, isSubmitting, query])

  function validateQuery() {
    const normalizedQuery = query.trim()
    if (!normalizedQuery) {
      setError('Enter a city name.')
      setStatus('invalid')
      return false
    }
    if (normalizedQuery.length < MIN_QUERY_LENGTH) {
      setError('Enter at least 3 characters.')
      setStatus('invalid')
      return false
    }
    return true
  }

  function selectLocation(location) {
    hasCommittedSearchRef.current = true
    setQuery(location.name)
    setSuggestions([])
    setActiveIndex(-1)
    setHasExplicitSelection(false)
    setError('')
    setStatus('submitting')
    onSearch(location)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isActive) onFocus()
    if (!validateQuery() || isSubmitting) return

    const explicitlySelectedLocation = hasExplicitSelection ? suggestions[activeIndex] : null
    if (explicitlySelectedLocation) {
      selectLocation(explicitlySelectedLocation)
      return
    }

    if (normalizeLocationName(query) === normalizeLocationName(currentLocation.name)) {
      selectLocation(currentLocation)
      return
    }

    const location = suggestions[activeIndex] ?? suggestions[0]
    if (location) {
      selectLocation(location)
      return
    }

    if (query.trim().toLowerCase() === DEFAULT_LOCATION.name.toLowerCase()) {
      selectLocation(DEFAULT_LOCATION)
      return
    }

    window.clearTimeout(suggestionsTimerRef.current)
    suggestionsTimerRef.current = null
    suggestionsControllerRef.current?.abort()
    submitControllerRef.current?.abort()
    const controller = new AbortController()
    submitControllerRef.current = controller
    setStatus('loading')
    setError('')

    try {
      const normalizedQuery = query.trim()
      const { results, layoutAlternative: alternative } = await findLocationSuggestions(
        normalizedQuery,
        controller.signal,
      )
      if (controller.signal.aborted) return

      if (results.length > 0) {
        setLayoutAlternative(alternative)
        selectLocation(results[0])
        return
      }

      setSuggestions([])
      setLayoutAlternative('')
      setError('No cities found. Check the spelling or keyboard layout.')
      setStatus('empty')
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setSuggestions([])
        setStatus('api-error')
        setError("We couldn't load city suggestions. Please try again.")
      }
    } finally {
      if (submitControllerRef.current === controller) submitControllerRef.current = null
    }
  }

  function handleInputChange(event) {
    const nextQuery = event.target.value
    submitControllerRef.current?.abort()
    hasCommittedSearchRef.current = false
    setQuery(nextQuery)
    setSuggestions([])
    setError('')
    setStatus('typing')
    setActiveIndex(-1)
    setHasExplicitSelection(false)
    setLayoutAlternative('')
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault()
      setHasExplicitSelection(true)
      setActiveIndex((index) => (index + 1) % suggestions.length)
    }
    if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault()
      setHasExplicitSelection(true)
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    }
    if (event.key === 'Escape') {
      setSuggestions([])
      setActiveIndex(-1)
      setHasExplicitSelection(false)
    }
  }

  function clearQuery() {
    submitControllerRef.current?.abort()
    hasCommittedSearchRef.current = false
    setQuery('')
    setSuggestions([])
    setActiveIndex(-1)
    setError('')
    setLayoutAlternative('')
    setStatus('focused')
    setHasExplicitSelection(false)
    inputRef.current?.focus()
  }

  const isExpanded = isActive && suggestions.length > 0

  useLayoutEffect(() => {
    const listbox = listboxRef.current
    if (!isExpanded || !listbox) return undefined

    function updateAvailableHeight() {
      const listTop = listbox.getBoundingClientRect().top
      const viewport = window.visualViewport
      const viewportBottom = viewport
        ? viewport.offsetTop + viewport.height
        : window.innerHeight
      const availableHeight = Math.max(0, Math.floor(viewportBottom - listTop - 20))
      listbox.style.setProperty('--city-suggestions-max-height', `${availableHeight}px`)
    }

    updateAvailableHeight()
    const searchWrap = rootRef.current?.closest('.home-search-wrap')
    const settleTimer = window.setTimeout(updateAvailableHeight, 900)
    window.addEventListener('resize', updateAvailableHeight)
    window.visualViewport?.addEventListener('resize', updateAvailableHeight)
    window.visualViewport?.addEventListener('scroll', updateAvailableHeight)
    searchWrap?.addEventListener('transitionend', updateAvailableHeight)

    return () => {
      window.clearTimeout(settleTimer)
      window.removeEventListener('resize', updateAvailableHeight)
      window.visualViewport?.removeEventListener('resize', updateAvailableHeight)
      window.visualViewport?.removeEventListener('scroll', updateAvailableHeight)
      searchWrap?.removeEventListener('transitionend', updateAvailableHeight)
    }
  }, [isExpanded, layoutAlternative, suggestions.length])

  useLayoutEffect(() => {
    if (!isExpanded || activeIndex < 0) return
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, isExpanded])

  return (
    <form className="city-search" role="search" onSubmit={handleSubmit} noValidate>
      <div className="city-search__control" ref={rootRef}>
        <label className="sr-only" htmlFor="city-search-input">
          Search for a city
        </label>
        <svg className="city-search__icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" />
        </svg>
        {isActive && onBack && (
          <button className="city-search__back" type="button" onClick={onBack} aria-label="Go back">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 5-7 7 7 7" />
            </svg>
            <span>Back</span>
          </button>
        )}
        <input
          ref={inputRef}
          id="city-search-input"
          className="city-search__input"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search a city"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isExpanded}
          aria-controls={listboxId}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={handleInputChange}
          onFocus={() => {
            setStatus('focused')
            onFocus()
          }}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button className="city-search__clear" type="button" onClick={clearQuery} aria-label="Clear city search">
            ×
          </button>
        )}
        <button className="city-search__submit" type="submit" disabled={isSubmitting}>
          <span>{isSubmitting ? 'Loading…' : 'Explore'}</span>
          <svg className="city-search__submit-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m8 5 7 7-7 7" />
          </svg>
        </button>

        {isExpanded && (
          <ul ref={listboxRef} className="city-search__suggestions" id={listboxId} role="listbox">
            {layoutAlternative && (
              <li className="city-search__correction" role="option" aria-disabled="true" aria-selected="false">
                Perhaps you meant “{layoutAlternative}”?
              </li>
            )}
            {suggestions.map((location, index) => (
              <li
                ref={(element) => {
                  optionRefs.current[index] = element
                }}
                id={`${listboxId}-${index}`}
                key={`${location.id}-${location.latitude}-${location.longitude}`}
                className={`city-search__option${index === activeIndex ? ' is-active' : ''}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectLocation(location)}
              >
                <span>{location.name}</span>
                <small>{getLocationLabel(location).replace(`${location.name}, `, '')}</small>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="city-search__feedback" aria-live="polite">
        {isActive && (
          <>
        {status === 'loading' && <span>Finding cities…</span>}
        {status === 'empty' && !error && <span>No cities found. Check the spelling or keyboard layout.</span>}
        {error && <span id={errorId} role="alert">{error}</span>}
          </>
        )}
      </div>
    </form>
  )
}

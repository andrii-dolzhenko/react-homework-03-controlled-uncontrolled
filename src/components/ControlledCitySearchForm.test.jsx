import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { findLocationSuggestions } from '../services/findLocationSuggestions'
import { ControlledCitySearchForm } from './ControlledCitySearchForm'

describe('ControlledCitySearchForm', () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  test('keeps the input value in React state', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))

    render(<ControlledCitySearchForm onSearch={vi.fn()} onFocus={vi.fn()} isSubmitting={false} />)
    const input = screen.getByRole('combobox', { name: /search for a city/i })

    await user.clear(input)
    await user.type(input, 'Paris')

    expect(input.value).toBe('Paris')
  })

  test.each([
    ['Kharkiv', 'en'],
    ['Харьков', 'ru'],
    ['Харків', 'uk'],
  ])('uses the correct primary language for %s', async (query, language) => {
    const requestSuggestions = vi.fn().mockResolvedValue([{ id: 1, name: query }])

    await findLocationSuggestions(query, new AbortController().signal, requestSuggestions)

    expect(requestSuggestions).toHaveBeenCalledTimes(1)
    expect(requestSuggestions).toHaveBeenCalledWith(query, expect.any(AbortSignal), language)
  })

  test('falls back from an empty Ukrainian response to English transliteration', async () => {
    const kharkiv = { id: 706483, name: 'Kharkiv', country: 'Ukraine', countryCode: 'UA' }
    const requestSuggestions = vi.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([kharkiv])

    const result = await findLocationSuggestions(
      'Харків',
      new AbortController().signal,
      requestSuggestions,
    )

    expect(requestSuggestions.mock.calls.map(([query, , language]) => [query, language])).toEqual([
      ['Харків', 'uk'],
      ['Kharkiv', 'en'],
    ])
    expect(result.results).toEqual([kharkiv])
    expect(result.layoutAlternative).toBe('')
  })

  test('shows validation for a query shorter than three characters', async () => {
    const user = userEvent.setup()
    render(<ControlledCitySearchForm onSearch={vi.fn()} onFocus={vi.fn()} isSubmitting={false} />)
    const input = screen.getByRole('combobox', { name: /search for a city/i })

    await user.clear(input)
    await user.type(input, 'Ky')
    fireEvent.submit(screen.getByRole('search'))

    expect(screen.getByRole('alert').textContent).toBe('Enter at least 3 characters.')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  test('shows validation for an empty first submit', async () => {
    const user = userEvent.setup()
    const onFocus = vi.fn()
    function SearchHarness() {
      const [isActive, setIsActive] = React.useState(false)
      return (
        <ControlledCitySearchForm
          initialQuery=""
          onSearch={vi.fn()}
          onFocus={() => {
            onFocus()
            setIsActive(true)
          }}
          isSubmitting={false}
          isActive={isActive}
        />
      )
    }

    render(<SearchHarness />)

    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(onFocus).toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('Enter a city name.')
  })

  test('opens with the current city selected when search becomes active', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))

    render(
      <ControlledCitySearchForm
        initialQuery="Paris"
        onSearch={vi.fn()}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )
    const input = screen.getByRole('combobox', { name: /search for a city/i })

    expect(input.value).toBe('Paris')
    expect(document.activeElement).toBe(input)
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(5)
  })

  test('preserves the caret when the focused day Search becomes active', () => {
    function SearchHarness() {
      const [isActive, setIsActive] = React.useState(false)
      return (
        <ControlledCitySearchForm
          initialQuery="Paris"
          onSearch={vi.fn()}
          onFocus={() => setIsActive(true)}
          isSubmitting={false}
          isActive={isActive}
        />
      )
    }

    render(<SearchHarness />)
    const input = screen.getByRole('combobox', { name: /search for a city/i })
    act(() => {
      input.focus()
      input.setSelectionRange(2, 2)
    })

    expect(document.activeElement).toBe(input)
    expect(input.selectionStart).toBe(2)
    expect(input.selectionEnd).toBe(2)
  })

  test('clears all visible search state only when the reset signal changes', async () => {
    const user = userEvent.setup()
    const props = {
      initialQuery: '',
      onSearch: vi.fn(),
      onFocus: vi.fn(),
      isSubmitting: false,
      isActive: true,
      resetSignal: 0,
    }
    const { rerender } = render(<ControlledCitySearchForm {...props} />)
    const input = screen.getByRole('combobox', { name: /search for a city/i })

    await user.type(input, 'Ky')
    fireEvent.submit(screen.getByRole('search'))
    expect(screen.getByRole('alert').textContent).toBe('Enter at least 3 characters.')
    expect(screen.getByRole('button', { name: /clear city search/i })).toBeTruthy()

    rerender(<ControlledCitySearchForm {...props} />)
    expect(input.value).toBe('Ky')

    rerender(<ControlledCitySearchForm {...props} resetSignal={1} />)
    expect(input.value).toBe('')
    expect(input.getAttribute('aria-invalid')).toBe('false')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button', { name: /clear city search/i })).toBeNull()

    await user.type(input, 'Paris')
    expect(input.value).toBe('Paris')
  })

  test('activates and submits the prefilled city on the first button click', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    const onFocus = vi.fn()

    render(
      <ControlledCitySearchForm
        initialQuery="Kharkiv"
        onSearch={onSearch}
        onFocus={onFocus}
        isSubmitting={false}
        isActive={false}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch.mock.calls[0][0].name).toBe('Kharkiv')
    expect(onFocus).toHaveBeenCalledTimes(1)
  })

  test('selects the loaded city by name without waiting for suggestions', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    const currentLocation = {
      id: 'lviv-ukraine',
      name: 'Lviv',
      latitude: 49.8397,
      longitude: 24.0297,
    }

    render(
      <ControlledCitySearchForm
        initialQuery="  LVIV  "
        currentLocation={currentLocation}
        onSearch={onSearch}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith(currentLocation)
  })

  test('submits the controlled form with Enter from the focused input', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    const currentLocation = {
      id: 'lviv-ukraine',
      name: 'Lviv',
      latitude: 49.8397,
      longitude: 24.0297,
    }

    render(
      <ControlledCitySearchForm
        initialQuery="Lviv"
        currentLocation={currentLocation}
        onSearch={onSearch}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: /search for a city/i }))
    await user.keyboard('{Enter}')

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith(currentLocation)
  })

  test('does not submit stale suggestions after the query changes', async () => {
    const onSearch = vi.fn()
    const paris = {
      id: 'paris-france',
      name: 'Paris',
      latitude: 48.8566,
      longitude: 2.3522,
    }
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [paris] }),
      })
      .mockResolvedValue({
        ok: true,
        json: async () => ({ results: [] }),
      })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <ControlledCitySearchForm
        initialQuery="Paris"
        onSearch={onSearch}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    expect(await screen.findByRole('option', { name: /paris/i })).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: /search for a city/i }), {
      target: { value: 'London' },
    })
    expect(screen.queryByRole('option')).toBeNull()

    fireEvent.submit(screen.getByRole('search'))
    expect(onSearch).not.toHaveBeenCalled()
    expect((await screen.findByRole('alert')).textContent).toBe('No cities found. Check the spelling or keyboard layout.')
  })

  test('resolves a new city immediately when submit beats the debounce', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{
          id: 'lviv-ukraine',
          name: 'Lviv',
          latitude: 49.8397,
          longitude: 24.0297,
          country: 'Ukraine',
          country_code: 'UA',
        }],
      }),
    }))

    render(
      <ControlledCitySearchForm
        initialQuery=""
        onSearch={onSearch}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    await user.type(screen.getByRole('combobox', { name: /search for a city/i }), 'Lviv')
    await user.click(screen.getByRole('button', { name: 'Explore' }))

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch.mock.calls[0][0].name).toBe('Lviv')
  })

  test('limits the listbox to the visible viewport and updates it on resize', async () => {
    let listTop = 410
    vi.stubGlobal('innerHeight', 500)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function getRect() {
      if (this.classList?.contains('city-search__suggestions')) {
        return { top: listTop, right: 700, bottom: listTop + 300, left: 100, width: 600, height: 300 }
      }
      return { top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0 }
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: Array.from({ length: 5 }, (_, index) => ({
          id: index + 1,
          name: `Paris ${index + 1}`,
          latitude: 48 + index,
          longitude: 2 + index,
          country: 'France',
        })),
      }),
    }))

    render(
      <ControlledCitySearchForm
        initialQuery="Paris"
        onSearch={vi.fn()}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    const listbox = await screen.findByRole('listbox')
    expect(listbox.style.getPropertyValue('--city-suggestions-max-height')).toBe('70px')

    listTop = 300
    fireEvent(window, new Event('resize'))
    expect(listbox.style.getPropertyValue('--city-suggestions-max-height')).toBe('180px')
  })

  test('scrolls the keyboard-active option into view and keeps combobox ARIA state', async () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: Array.from({ length: 5 }, (_, index) => ({
          id: index + 1,
          name: `London ${index + 1}`,
          latitude: 51 + index,
          longitude: index,
          country: 'United Kingdom',
        })),
      }),
    }))

    render(
      <ControlledCitySearchForm
        initialQuery="London"
        onSearch={vi.fn()}
        onFocus={vi.fn()}
        isSubmitting={false}
        isActive
      />,
    )

    const input = screen.getByRole('combobox', { name: /search for a city/i })
    const options = await screen.findAllByRole('option')
    scrollIntoView.mockClear()
    for (let index = 1; index < options.length; index += 1) {
      fireEvent.keyDown(input, { key: 'ArrowDown' })
    }

    const lastOption = options.at(-1)
    expect(lastOption.getAttribute('aria-selected')).toBe('true')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id)
    expect(input.getAttribute('aria-activedescendant')).toBe(lastOption.id)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })

    fireEvent.keyDown(input, { key: 'Escape' })
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})

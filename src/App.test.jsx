import React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'
import { fetchCitySuggestions, fetchWeather } from './services/openMeteoApi'

vi.mock('./components/HeroBackgroundVideo', () => ({
  HeroBackgroundVideo: () => <div data-testid="hero-background" />,
}))

vi.mock('./components/WeatherDashboard', () => ({
  WeatherDashboard: ({
    location,
    weather,
    latestObservation,
    onHome,
    onSearchFocus,
    onSaveObservation,
    onResetObservation,
  }) => (
    <main>
      <h1>{location.name} dashboard</h1>
      <span>{weather.marker}</span>
      <button type="button" onClick={onHome}>Home</button>
      <button type="button" onClick={onSearchFocus}>Search another city</button>
      <button
        type="button"
        onClick={() => onSaveObservation({ city: location.name, condition: 'Clear' })}
      >
        Save mock observation
      </button>
      <button type="button" onClick={onResetObservation}>Reset mock observation</button>
      {latestObservation && (
        <section aria-label="Latest observation">
          <span>{latestObservation.city}</span>
          <span>{latestObservation.condition}</span>
        </section>
      )}
    </main>
  ),
}))

vi.mock('./services/openMeteoApi', () => ({
  fetchCitySuggestions: vi.fn(),
  fetchWeather: vi.fn(),
}))

vi.mock('./utils/formatWeatherData', () => ({
  formatWeatherData: (response) => response,
}))

const PARIS = {
  id: 'paris-france',
  name: 'Paris',
  admin1: 'Île-de-France',
  country: 'France',
  countryCode: 'FR',
  latitude: 48.8566,
  longitude: 2.3522,
  timezone: 'Europe/Paris',
}

describe('App city search navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchCitySuggestions.mockResolvedValue([])
  })

  test('returns from search to the previously opened city without another request', async () => {
    const user = userEvent.setup()
    fetchWeather
      .mockResolvedValueOnce({ marker: 'Kharkiv weather' })
      .mockImplementationOnce(() => new Promise(() => {}))

    render(<App />)
    await waitFor(() => expect(fetchWeather).toHaveBeenCalledTimes(1))

    const homeInput = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.focus(homeInput)
    await user.type(homeInput, 'Kharkiv')
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByRole('heading', { name: 'Kharkiv dashboard' })).toBeTruthy()

    fetchCitySuggestions.mockResolvedValue([PARIS])
    await user.click(screen.getByRole('button', { name: /search another city/i }))
    const input = screen.getByRole('combobox', { name: /search for a city/i })
    await user.clear(input)
    await user.type(input, 'Paris')
    await user.click(await screen.findByRole('option', { name: /paris/i }))
    await waitFor(() => expect(fetchWeather).toHaveBeenCalledTimes(2))

    await user.click(screen.getByRole('button', { name: /go back/i }))

    expect(screen.getByRole('heading', { name: 'Kharkiv dashboard' })).toBeTruthy()
    expect(screen.getByText('Kharkiv weather')).toBeTruthy()
    expect(fetchWeather).toHaveBeenCalledTimes(2)
    expect(fetchWeather.mock.calls[1][1].aborted).toBe(true)
  })

  test('Home clears every search state while cached city searches reuse loaded weather', async () => {
    const user = userEvent.setup()
    fetchWeather
      .mockResolvedValueOnce({ marker: 'Kharkiv weather' })
      .mockResolvedValueOnce({ marker: 'Paris weather' })

    render(<App />)
    await waitFor(() => expect(fetchWeather).toHaveBeenCalledTimes(1))

    const homeInput = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.focus(homeInput)
    await user.type(homeInput, 'Kharkiv')
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByRole('heading', { name: 'Kharkiv dashboard' })).toBeTruthy()

    fetchCitySuggestions.mockResolvedValue([PARIS])
    await user.click(screen.getByRole('button', { name: /search another city/i }))
    const dashboardSearch = screen.getByRole('combobox', { name: /search for a city/i })
    expect(dashboardSearch.value).toBe('Kharkiv')
    expect(dashboardSearch.selectionStart).toBe(0)
    expect(dashboardSearch.selectionEnd).toBe('Kharkiv'.length)

    await user.clear(dashboardSearch)
    await user.type(dashboardSearch, 'Paris')
    await user.click(await screen.findByRole('option', { name: /paris/i }))
    expect(await screen.findByRole('heading', { name: 'Paris dashboard' })).toBeTruthy()
    expect(fetchWeather).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: /search another city/i }))
    const searchWithError = screen.getByRole('combobox', { name: /search for a city/i })
    await user.clear(searchWithError)
    await user.type(searchWithError, 'Pa')
    fireEvent.submit(screen.getByRole('search'))
    expect(screen.getByRole('alert').textContent).toBe('Enter at least 3 characters.')

    await user.click(screen.getByRole('button', { name: /return to the atmos home screen/i }))
    const cleanHomeInput = screen.getByRole('combobox', { name: /search for a city/i })
    expect(cleanHomeInput.value).toBe('')
    expect(cleanHomeInput.placeholder).toBe('Search a city')
    expect(cleanHomeInput.getAttribute('aria-invalid')).toBe('false')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('option')).toBeNull()
    expect(screen.queryByRole('button', { name: /clear city search/i })).toBeNull()
    expect(screen.queryByText(/perhaps you meant/i)).toBeNull()

    fireEvent.focus(cleanHomeInput)
    await user.type(cleanHomeInput, 'Paris')
    await user.click(screen.getByRole('button', { name: 'Explore' }))
    expect(await screen.findByRole('heading', { name: 'Paris dashboard' })).toBeTruthy()
    expect(screen.getByText('Paris weather')).toBeTruthy()
    expect(fetchWeather).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: 'Home' }))
    expect(screen.getByRole('combobox', { name: /search for a city/i }).value).toBe('')
    expect(screen.queryByRole('button', { name: /clear city search/i })).toBeNull()
  })

  test('keeps an empty Search and one neutral status slot through the initial weather load', async () => {
    let resolveWeather
    fetchWeather.mockImplementationOnce(() => new Promise((resolve) => {
      resolveWeather = resolve
    }))

    render(<App />)
    const input = screen.getByRole('combobox', { name: /search for a city/i })
    const statusSlot = screen.getByRole('status')

    expect(input.value).toBe('')
    expect(input.placeholder).toBe('Search a city')
    await waitFor(() => expect(statusSlot.textContent).toBe('Loading live weather…'))
    expect(statusSlot.textContent).not.toContain('Kharkiv')

    await act(async () => {
      resolveWeather({ marker: 'Kharkiv weather' })
    })

    await waitFor(() => expect(statusSlot.textContent).toBe(''))
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('Search a city')
    expect(screen.getByRole('status')).toBe(statusSlot)
  })

  test('keeps the same focused Search node through the day-to-stars transition', async () => {
    fetchWeather.mockImplementationOnce(() => new Promise(() => {}))
    render(<App />)

    const input = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.change(input, { target: { value: 'Kyiv' } })
    fireEvent.focus(input)

    expect(screen.getByRole('combobox', { name: /search for a city/i })).toBe(input)
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('Kyiv')
    const back = screen.getByRole('button', { name: 'Go back' })
    expect(back.closest('.city-search__control')).toBe(input.closest('.city-search__control'))

    fireEvent.click(back)
    expect(screen.getByRole('combobox', { name: /search for a city/i })).toBe(input)
    expect(input.value).toBe('Kyiv')
    expect(screen.queryByRole('button', { name: 'Go back' })).toBeNull()
  })

  test('keeps one App-owned observation across navigation and Reset removes it for the session', async () => {
    const user = userEvent.setup()
    fetchWeather
      .mockResolvedValueOnce({ marker: 'Kharkiv weather' })
      .mockResolvedValueOnce({ marker: 'Paris weather' })

    render(<App />)
    await waitFor(() => expect(fetchWeather).toHaveBeenCalledTimes(1))

    const homeInput = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.focus(homeInput)
    await user.type(homeInput, 'Kharkiv')
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByRole('heading', { name: 'Kharkiv dashboard' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Save mock observation' }))
    expect(screen.getByRole('region', { name: 'Latest observation' }).textContent).toContain('Kharkiv')

    await user.click(screen.getByRole('button', { name: 'Home' }))
    const cleanHomeInput = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.focus(cleanHomeInput)
    await user.type(cleanHomeInput, 'Kharkiv')
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByRole('region', { name: 'Latest observation' })).toBeTruthy()

    fetchCitySuggestions.mockResolvedValue([PARIS])
    await user.click(screen.getByRole('button', { name: /search another city/i }))
    const cityInput = screen.getByRole('combobox', { name: /search for a city/i })
    await user.clear(cityInput)
    await user.type(cityInput, 'Paris')
    await user.click(await screen.findByRole('option', { name: /paris/i }))
    expect(await screen.findByRole('heading', { name: 'Paris dashboard' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Latest observation' }).textContent).toContain('Kharkiv')

    await user.click(screen.getByRole('button', { name: 'Save mock observation' }))
    expect(screen.getAllByRole('region', { name: 'Latest observation' })).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Latest observation' }).textContent).toContain('Paris')

    await user.click(screen.getByRole('button', { name: 'Reset mock observation' }))
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Home' }))
    const finalHomeInput = screen.getByRole('combobox', { name: /search for a city/i })
    fireEvent.focus(finalHomeInput)
    await user.type(finalHomeInput, 'Paris')
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByRole('heading', { name: 'Paris dashboard' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()
  })

  test('does not reopen search when a submitted city resolves after Back', async () => {
    const user = userEvent.setup()
    let resolveSuggestions
    fetchWeather.mockResolvedValueOnce({ marker: 'Kharkiv weather' })
    fetchCitySuggestions.mockImplementationOnce(() => new Promise((resolve) => {
      resolveSuggestions = resolve
    }))

    render(<App />)
    await waitFor(() => expect(fetchWeather).toHaveBeenCalledTimes(1))

    const input = screen.getByRole('combobox', { name: /search for a city/i })
    await user.click(input)
    await user.type(input, 'Paris')
    await user.click(screen.getByRole('button', { name: 'Explore' }))
    await waitFor(() => expect(fetchCitySuggestions).toHaveBeenCalledTimes(1))

    await user.click(screen.getByRole('button', { name: /go back/i }))
    await act(async () => resolveSuggestions([PARIS]))

    expect(screen.getByRole('heading', { name: /read the atmosphere/i })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /paris dashboard/i })).toBeNull()
    expect(fetchWeather).toHaveBeenCalledTimes(1)
  })
})

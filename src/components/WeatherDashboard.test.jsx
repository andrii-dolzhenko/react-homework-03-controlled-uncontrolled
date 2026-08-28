import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { WeatherDashboard } from './WeatherDashboard'

vi.mock('./AtmosHeader', () => ({
  AtmosHeader: ({ children }) => <header>{children}</header>,
}))
vi.mock('./DashboardCitySearchTrigger', () => ({
  DashboardCitySearchTrigger: () => <div />,
}))
vi.mock('./CurrentConditionsCard', () => ({ CurrentConditionsCard: () => <div /> }))
vi.mock('./HourlyWeatherCard', () => ({ HourlyWeatherCard: () => <div /> }))
vi.mock('./DailyForecast', () => ({ DailyForecast: () => <div /> }))
vi.mock('./CityInformationCard', () => ({ CityInformationCard: () => <div /> }))

describe('WeatherDashboard observation form', () => {
  test('passes the current live temperature into the uncontrolled form', () => {
    render(
      <WeatherDashboard
        location={{ name: 'Lviv' }}
        weather={{ current: { temperature: 21 } }}
        onHome={vi.fn()}
        onSearchFocus={vi.fn()}
      />,
    )

    const temperature = screen.getByLabelText(/^Observed temperature/)
    expect(temperature.value).toBe('21')
    expect(temperature.defaultValue).toBe('21')
  })

  test('passes the App-owned observation reset callback through to the form', () => {
    const onResetObservation = vi.fn()
    render(
      <WeatherDashboard
        location={{ name: 'Lviv' }}
        weather={{ current: { temperature: 21 } }}
        latestObservation={{
          city: 'Lviv',
          condition: 'Clear',
          temperature: 21,
          observedAt: '2026-08-27T09:00',
          precipitation: 'None',
          notes: '',
        }}
        onHome={vi.fn()}
        onSearchFocus={vi.fn()}
        onSaveObservation={vi.fn()}
        onResetObservation={onResetObservation}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onResetObservation).toHaveBeenCalledTimes(1)
  })
})

import React from 'react'
import { AtmosHeader } from './AtmosHeader'
import { CityInformationCard } from './CityInformationCard'
import { CurrentConditionsCard } from './CurrentConditionsCard'
import { DashboardCitySearchTrigger } from './DashboardCitySearchTrigger'
import { DailyForecast } from './DailyForecast'
import { HourlyWeatherCard } from './HourlyWeatherCard'
import { UncontrolledWeatherObservationForm } from './UncontrolledWeatherObservationForm'

export function WeatherDashboard({
  location,
  weather,
  latestObservation,
  onHome,
  onSearchFocus,
  onSaveObservation,
  onResetObservation,
}) {
  return (
    <div className="dashboard-page">
      <div className="dashboard-shell">
        <AtmosHeader showHome onHome={onHome}>
          <DashboardCitySearchTrigger currentCity={location.name} onActivate={onSearchFocus} />
        </AtmosHeader>
        <main className="dashboard-main">
          <div className="dashboard-grid">
            <CurrentConditionsCard location={location} weather={weather} />
            <HourlyWeatherCard weather={weather} />
          </div>
          <DailyForecast weather={weather} />
          <CityInformationCard location={location} />
          <UncontrolledWeatherObservationForm
            cityName={location.name}
            currentTemperature={weather.current.temperature}
            latestObservation={latestObservation}
            onSaveObservation={onSaveObservation}
            onResetObservation={onResetObservation}
          />
        </main>
      </div>
    </div>
  )
}

import React from 'react'
import { WeatherIcon } from './WeatherIcon'

function displayValue(value, suffix = '') {
  return value === null || value === undefined ? '—' : `${value}${suffix}`
}

export function CurrentConditionsCard({ location, weather }) {
  const date = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${weather.current.time.slice(0, 10)}T12:00:00Z`))

  return (
    <section className="current-card" aria-labelledby="current-conditions-title">
      <div className="current-card__heading">
        <div>
          <div className="section-kicker section-kicker--light">CURRENT CONDITIONS</div>
          <h1 id="current-conditions-title">{location.name}</h1>
          <p>{location.country} · {date}</p>
        </div>
        <WeatherIcon type={weather.current.weather.icon} label={weather.current.weather.label} large />
      </div>

      <div className="current-card__temperature">
        <strong>{displayValue(weather.current.temperature, '°')}</strong>
        <div>
          <span>{weather.current.weather.label}</span>
          <small>Feels like {displayValue(weather.current.feelsLike, '°')}</small>
        </div>
      </div>

      <dl className="current-card__metrics">
        <div><dt>High / Low</dt><dd>{displayValue(weather.current.high, '°')} / {displayValue(weather.current.low, '°')}</dd></div>
        <div><dt>Humidity</dt><dd>{displayValue(weather.current.humidity, '%')}</dd></div>
        <div><dt>Wind</dt><dd>{displayValue(weather.current.windSpeed, ' km/h')}</dd></div>
        <div><dt>Pressure</dt><dd>{displayValue(weather.current.pressure, ' hPa')}</dd></div>
      </dl>
    </section>
  )
}

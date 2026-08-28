import React from 'react'
import { WeatherIcon } from './WeatherIcon'

export function DailyForecast({ weather }) {
  return (
    <section className="forecast-card" aria-labelledby="forecast-title">
      <div className="section-kicker">7-DAY FORECAST</div>
      <h2 id="forecast-title">The week ahead</h2>
      <div className="forecast-list">
        {weather.daily.map((day, index) => {
          const weekday = index === 0
            ? 'Today'
            : new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T12:00:00Z`))
          return (
            <article className="forecast-day" key={day.date}>
              <h3>{weekday}</h3>
              <WeatherIcon type={day.weather.icon} label={day.weather.label} />
              <span>{day.high ?? '—'}°</span>
              <small>{day.low ?? '—'}°</small>
              <em>{day.precipitation ?? '—'}%</em>
            </article>
          )
        })}
      </div>
    </section>
  )
}

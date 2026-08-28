import React from 'react'
import { WeatherIcon } from './WeatherIcon'

export function HourlyWeatherCard({ weather }) {
  const temperatures = weather.hourly.map((item) => item.temperature ?? 0)
  const max = Math.max(...temperatures)
  const min = Math.min(...temperatures)
  const spread = Math.max(max - min, 1)

  return (
    <section className="hourly-card" aria-labelledby="hourly-title">
      <div className="hourly-card__heading">
        <div>
          <div className="section-kicker section-kicker--muted">NEXT 18 HOURS</div>
          <h2 id="hourly-title">Hourly outlook</h2>
        </div>
        <div className="hourly-card__summary">
          <span>Humidity</span><strong>{weather.current.humidity ?? '—'}%</strong>
          <span>Wind</span><strong>{weather.current.windSpeed ?? '—'} km/h</strong>
        </div>
      </div>

      <div className="hourly-chart" role="list" aria-label="Hourly temperature forecast">
        {weather.hourly.map((item) => {
          const height = 44 + (((item.temperature ?? min) - min) / spread) * 60
          const time = new Intl.DateTimeFormat('en', { hour: 'numeric', timeZone: 'UTC' }).format(new Date(`${item.time}:00Z`))
          return (
            <div className="hourly-chart__item" role="listitem" key={item.time}>
              <span>{time}</span>
              <WeatherIcon type={item.weather.icon} label={item.weather.label} />
              <strong>{item.temperature ?? '—'}°</strong>
              <div className="hourly-chart__bar"><i style={{ height: `${height}px` }} /></div>
              <small>{item.precipitation ?? '—'}% rain</small>
            </div>
          )
        })}
      </div>
    </section>
  )
}

import React from 'react'

export function WeatherIcon({ type = 'sun-cloud', label = '', large = false }) {
  return (
    <span
      className={`weather-icon weather-icon--${type}${large ? ' weather-icon--large' : ''}`}
      role="img"
      aria-label={label}
    >
      <span className="weather-icon__sun" />
      <span className="weather-icon__cloud" />
      <span className="weather-icon__drops" />
      <span className="weather-icon__bolt" />
    </span>
  )
}

import React from 'react'

export function DashboardCitySearchTrigger({ currentCity, onActivate }) {
  return (
    <button
      className="dashboard-search-trigger"
      type="button"
      onClick={onActivate}
      aria-label={`Search another city. Current city: ${currentCity}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m16.5 16.5 4 4" />
      </svg>
      <span>Search another city</span>
      <strong>{currentCity}</strong>
    </button>
  )
}

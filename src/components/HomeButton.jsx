import React from 'react'

export function HomeButton({ onClick, inverse = false }) {
  return (
    <button
      className={`home-button${inverse ? ' home-button--inverse' : ''}`}
      type="button"
      onClick={onClick}
      aria-label="Return to the ATMOS home screen"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z" />
      </svg>
      <span>Home</span>
    </button>
  )
}

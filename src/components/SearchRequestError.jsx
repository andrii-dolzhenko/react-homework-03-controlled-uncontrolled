import React from 'react'

export function SearchRequestError({ onRetry, onBack }) {
  return (
    <div className="search-request-error" role="alert">
      <strong>We couldn’t load the weather.</strong>
      <span>Check your connection and try again.</span>
      <div>
        <button className="button button--light" type="button" onClick={onRetry}>Retry</button>
        <button className="button button--ghost-light" type="button" onClick={onBack}>Back</button>
      </div>
    </div>
  )
}

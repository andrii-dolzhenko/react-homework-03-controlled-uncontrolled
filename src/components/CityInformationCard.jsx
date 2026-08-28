import React, { useEffect, useState } from 'react'
import { fetchCityInformation } from '../services/wikipediaApi'

export function CityInformationCard({ location }) {
  const [status, setStatus] = useState('loading')
  const [cityInformation, setCityInformation] = useState(null)
  const [error, setError] = useState('')
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCityInformation() {
      setStatus('loading')
      setError('')
      setImageFailed(false)
      try {
        const information = await fetchCityInformation(location.name, controller.signal)
        setCityInformation(information)
        setStatus(information ? 'success' : 'empty')
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError("We couldn't load the city story right now.")
          setStatus('error')
        }
      }
    }

    loadCityInformation()
    return () => controller.abort()
  }, [location.name])

  return (
    <section className="city-card" aria-labelledby="city-story-title">
      <div className="city-card__content">
        <div className="section-kicker">LOCAL CONTEXT · WIKIPEDIA</div>
        <h2 id="city-story-title">A little about {location.name}</h2>
        <p className="city-card__location">{[location.admin1, location.country].filter(Boolean).join(', ')}</p>

        {status === 'loading' && <div className="city-card__loading" role="status">Loading city information…</div>}
        {status === 'empty' && <p>No city article was found for this location.</p>}
        {status === 'error' && <p role="alert">{error}</p>}
        {status === 'success' && cityInformation && (
          <>
            <p className="city-card__summary">{cityInformation.summary || 'An introduction is not available for this city.'}</p>
            {cityInformation.articleUrl && (
              <a className="text-link" href={cityInformation.articleUrl} target="_blank" rel="noreferrer">
                Read on Wikipedia
                <svg className="text-link__icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            )}
          </>
        )}
      </div>

      <div className="city-card__media">
        {status === 'success' && cityInformation?.imageUrl && !imageFailed ? (
          <img
            src={cityInformation.imageUrl}
            alt={`View of ${location.name}`}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="city-card__placeholder" aria-hidden="true"><span>ATMOS</span></div>
        )}
      </div>
    </section>
  )
}

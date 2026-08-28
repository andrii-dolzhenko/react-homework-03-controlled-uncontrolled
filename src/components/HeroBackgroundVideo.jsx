import React, { useEffect, useRef } from 'react'

export function HeroBackgroundVideo({ isNight }) {
  const rootRef = useRef(null)
  const meadowRef = useRef(null)
  const starsRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let isVisible = true

    function syncPlayback() {
      const shouldPlay = isVisible && !document.hidden && !reducedMotion.matches
      const playbackTargets = [
        [meadowRef.current, shouldPlay],
        [starsRef.current, shouldPlay && isNight],
      ]

      playbackTargets.forEach(([video, canPlay]) => {
        if (!video) return
        if (!canPlay) {
          video.pause()
          return
        }

        video.play().catch(() => {
          // Muted autoplay may still be blocked by a browser policy.
        })
      })
    }

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting
      syncPlayback()
    })

    if (root) observer.observe(root)
    document.addEventListener('visibilitychange', syncPlayback)
    reducedMotion.addEventListener('change', syncPlayback)
    syncPlayback()

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', syncPlayback)
      reducedMotion.removeEventListener('change', syncPlayback)
    }
  }, [isNight])

  return (
    <div className="home-scene__media" ref={rootRef} aria-hidden="true">
      <div
        className="home-scene__meadow"
        style={{ backgroundImage: `url("${import.meta.env.BASE_URL}media/atmos-meadow-poster.webp")` }}
      >
        <video
          ref={meadowRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={`${import.meta.env.BASE_URL}media/atmos-meadow-poster.webp`}
        >
          <source
            src={`${import.meta.env.BASE_URL}media/atmos-meadow-mobile.mp4`}
            media="(max-width: 767px)"
            type="video/mp4"
          />
          <source src={`${import.meta.env.BASE_URL}media/atmos-meadow-desktop.mp4`} type="video/mp4" />
        </video>
      </div>

      <div
        className="home-scene__stars"
        style={{ backgroundImage: `url("${import.meta.env.BASE_URL}media/atmos-stars-seamless-poster.webp")` }}
      >
        <video
          ref={starsRef}
          autoPlay={isNight}
          muted
          loop
          playsInline
          preload="metadata"
          poster={`${import.meta.env.BASE_URL}media/atmos-stars-seamless-poster.webp`}
        >
          <source
            src={`${import.meta.env.BASE_URL}media/atmos-stars-seamless-mobile.mp4`}
            media="(max-width: 767px)"
            type="video/mp4"
          />
          <source src={`${import.meta.env.BASE_URL}media/atmos-stars-seamless-desktop.mp4`} type="video/mp4" />
        </video>
      </div>

      <div className="home-scene__night-gradient" />
    </div>
  )
}

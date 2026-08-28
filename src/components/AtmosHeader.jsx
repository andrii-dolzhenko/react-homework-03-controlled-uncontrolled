import React from 'react'
import { HomeButton } from './HomeButton'

export function AtmosHeader({ showHome = false, onHome, inverse = false, children }) {
  const hasCenterContent = Boolean(children)

  return (
    <header
      className={`atmos-header${inverse ? ' atmos-header--inverse' : ''}${hasCenterContent ? ' atmos-header--with-center' : ''}`}
    >
      <button className="brand" type="button" onClick={onHome} aria-label="ATMOS home">
        ATMOS
      </button>
      {hasCenterContent && <div className="atmos-header__center">{children}</div>}
      {showHome && <HomeButton onClick={onHome} inverse={inverse} />}
    </header>
  )
}

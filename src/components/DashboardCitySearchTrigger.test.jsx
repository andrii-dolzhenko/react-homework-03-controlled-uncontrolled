import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { DashboardCitySearchTrigger } from './DashboardCitySearchTrigger'

describe('DashboardCitySearchTrigger', () => {
  test('opens city search without submitting a request itself', () => {
    const onActivate = vi.fn()

    render(<DashboardCitySearchTrigger currentCity="Kharkiv" onActivate={onActivate} />)
    fireEvent.click(
      screen.getByRole('button', { name: /search another city\. current city: kharkiv/i }),
    )

    expect(onActivate).toHaveBeenCalledTimes(1)
  })
})

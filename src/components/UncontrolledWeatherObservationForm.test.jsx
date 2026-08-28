import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { UncontrolledWeatherObservationForm } from './UncontrolledWeatherObservationForm'

const TEMPERATURE_HINT = '(live value pre-filled; −90 to 60°C, up to one decimal place)'

const getCondition = () => screen.getByLabelText(/^Condition/)
const getTemperature = () => screen.getByLabelText(/^Observed temperature/)
const getObservedAt = () => screen.getByLabelText(/^Date and time/)
const getPrecipitation = () => screen.getByLabelText(/^Precipitation/)
const getNotes = () => screen.getByLabelText(/^Notes/)
const getSaveButton = () => screen.getByRole('button', { name: /save observation/i })
const getLatestObservation = () => screen.getByRole('region', { name: 'Latest observation' })

function getLatestValue(term) {
  return within(getLatestObservation()).getByText(term, { selector: 'dt' }).nextElementSibling.textContent
}

function formatObservedAt(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

describe('UncontrolledWeatherObservationForm', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  test('uses the live temperature as an uncontrolled default value', () => {
    const { rerender } = render(
      <UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={21} />,
    )

    const temperature = getTemperature()
    expect(temperature.value).toBe('21')
    expect(temperature.defaultValue).toBe('21')

    fireEvent.input(temperature, { target: { value: '18.5' } })
    rerender(<UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={21} />)
    expect(temperature.value).toBe('18.5')
    expect(temperature.defaultValue).toBe('21')
  })

  test('preserves a zero live temperature', () => {
    render(<UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={0} />)

    expect(getTemperature().value).toBe('0')
    expect(getTemperature().defaultValue).toBe('0')
  })

  test('creates a semantic Latest observation when the user selects only Condition', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-27T13:43:00.000Z'))
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={21} />)

    const initialObservedAt = getObservedAt().value
    fireEvent.change(getCondition(), { target: { value: 'Overcast' } })
    fireEvent.submit(getSaveButton().closest('form'))

    expect(screen.getByRole('status').textContent).toBe('Observation saved.')
    const latestObservation = getLatestObservation()
    expect(latestObservation.querySelector('dl')).toBeTruthy()
    expect(getLatestValue('City')).toBe('Lviv')
    expect(getLatestValue('Date and time')).toBe(formatObservedAt(initialObservedAt))
    expect(getLatestValue('Condition')).toBe('Overcast')
    expect(getLatestValue('Observed temperature')).toBe('21°C')
    expect(getLatestValue('Precipitation')).toBe('No precipitation')
    expect(within(latestObservation).queryByText('Notes', { selector: 'dt' })).toBeNull()
    expect(getCondition().value).toBe('')
    expect(getTemperature().value).toBe('21')
    expect(getPrecipitation().value).toBe('None')
    expect(getNotes().value).toBe('')
  })

  test('requires manual temperature input when the API value is missing', async () => {
    const user = userEvent.setup()
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={null} />)

    expect(getTemperature().value).toBe('')
    await user.selectOptions(getCondition(), 'Clear')
    await user.click(getSaveButton())
    expect(screen.getByText('Enter a temperature.')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('')
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()

    await user.type(getTemperature(), '18.5')
    expect(screen.queryByText('Enter a temperature.')).toBeNull()
    await user.click(getSaveButton())
    expect(screen.getByRole('status').textContent).toBe('Observation saved.')
    expect(getLatestValue('Observed temperature')).toBe('18.5°C')
  })

  test('shows inline Condition validation without invoking a browser bubble', async () => {
    const user = userEvent.setup()
    const reportValidity = vi.spyOn(HTMLFormElement.prototype, 'reportValidity')
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={20} />)

    await user.click(getSaveButton())
    expect(screen.getByText('Select a condition.')).toBeTruthy()
    expect(getCondition().getAttribute('aria-invalid')).toBe('true')
    expect(reportValidity).not.toHaveBeenCalled()

    await user.selectOptions(getCondition(), 'Rain')
    expect(screen.queryByText('Select a condition.')).toBeNull()
    expect(getCondition().getAttribute('aria-invalid')).toBe('false')
  })

  test('keeps both permanent feedback slots in the same DOM positions', () => {
    const { container } = render(
      <UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={null} />,
    )
    const slotsBefore = [...container.querySelectorAll('.observation-form__feedback')]

    fireEvent.submit(getSaveButton().closest('form'))
    expect(screen.getByText('Select a condition.')).toBeTruthy()
    expect(screen.getByText('Enter a temperature.')).toBeTruthy()

    const slotsWithErrors = [...container.querySelectorAll('.observation-form__feedback')]
    expect(slotsWithErrors).toHaveLength(2)
    expect(slotsWithErrors[0]).toBe(slotsBefore[0])
    expect(slotsWithErrors[1]).toBe(slotsBefore[1])

    fireEvent.change(getCondition(), { target: { value: 'Clear' } })
    fireEvent.input(getTemperature(), { target: { value: '18.5' } })
    const slotsAfterCorrection = [...container.querySelectorAll('.observation-form__feedback')]
    expect(slotsAfterCorrection[0]).toBe(slotsBefore[0])
    expect(slotsAfterCorrection[1]).toBe(slotsBefore[1])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('validates range, numeric input and one-decimal precision immediately', () => {
    render(<UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={20} />)
    const temperature = getTemperature()

    fireEvent.input(temperature, { target: { value: '' } })
    expect(screen.getByText('Enter a temperature.')).toBeTruthy()

    Object.defineProperty(temperature, 'validity', {
      configurable: true,
      get: () => ({ badInput: true, stepMismatch: false }),
    })
    fireEvent.blur(temperature)
    expect(screen.getByText('Enter a numeric temperature.')).toBeTruthy()
    Reflect.deleteProperty(temperature, 'validity')

    fireEvent.input(temperature, { target: { value: '61' } })
    expect(screen.getByText('Enter a temperature from −90 to 60°C.')).toBeTruthy()
    fireEvent.input(temperature, { target: { value: '18.55' } })
    expect(screen.getByText('Use no more than one decimal place.')).toBeTruthy()

    for (const value of ['-90', '60', '0', '-0.1', '18.5']) {
      fireEvent.input(temperature, { target: { value } })
      fireEvent.blur(temperature)
      expect(screen.queryByRole('alert')).toBeNull()
      expect(temperature.getAttribute('aria-invalid')).toBe('false')
    }
  })

  test.each([
    ['+20', '20°C'],
    ['-0', '0°C'],
  ])('normalizes %s before saving', (inputValue, displayedValue) => {
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={21} />)
    fireEvent.change(getCondition(), { target: { value: 'Clear' } })
    fireEvent.input(getTemperature(), { target: { value: inputValue } })
    fireEvent.submit(getSaveButton().closest('form'))

    expect(getLatestValue('Observed temperature')).toBe(displayedValue)
  })

  test('restores an empty observation time to the current local time on submit', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-27T14:00:00.000Z'))
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={20} />)

    fireEvent.change(getCondition(), { target: { value: 'Clear' } })
    fireEvent.change(getObservedAt(), { target: { value: '' } })
    fireEvent.submit(getSaveButton().closest('form'))

    expect(getLatestValue('Date and time')).toBe(formatObservedAt(getObservedAt().value))
  })

  test('uses user-edited temperature, time, precipitation and notes', async () => {
    const user = userEvent.setup()
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={21} />)

    await user.selectOptions(getCondition(), 'Rain')
    fireEvent.input(getTemperature(), { target: { value: '18.5' } })
    fireEvent.change(getObservedAt(), { target: { value: '2026-08-27T12:35' } })
    await user.selectOptions(getPrecipitation(), 'Light')
    await user.type(getNotes(), 'Warm in the sun')
    await user.click(getSaveButton())

    expect(getLatestValue('City')).toBe('Lviv')
    expect(getLatestValue('Date and time')).toBe(formatObservedAt('2026-08-27T12:35'))
    expect(getLatestValue('Condition')).toBe('Rain')
    expect(getLatestValue('Observed temperature')).toBe('18.5°C')
    expect(getLatestValue('Precipitation')).toBe('Light precipitation')
    expect(getLatestValue('Notes')).toBe('Warm in the sun')
  })

  test('a later submit replaces the previous observation instead of adding another', () => {
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={21} />)

    fireEvent.change(getCondition(), { target: { value: 'Clear' } })
    fireEvent.submit(getSaveButton().closest('form'))
    expect(getLatestValue('Condition')).toBe('Clear')

    fireEvent.change(getCondition(), { target: { value: 'Snow' } })
    fireEvent.input(getTemperature(), { target: { value: '24' } })
    fireEvent.submit(getSaveButton().closest('form'))

    expect(screen.getAllByRole('region', { name: 'Latest observation' })).toHaveLength(1)
    expect(getLatestValue('Condition')).toBe('Snow')
    expect(getLatestValue('Observed temperature')).toBe('24°C')
  })

  test('keeps the in-memory Latest observation when the Dashboard form remounts', () => {
    function ObservationHarness() {
      const [latestObservation, setLatestObservation] = React.useState(null)
      const [showForm, setShowForm] = React.useState(true)
      return (
        <>
          <button type="button" onClick={() => setShowForm((visible) => !visible)}>Toggle form</button>
          {showForm && (
            <UncontrolledWeatherObservationForm
              cityName="Lviv"
              currentTemperature={21}
              latestObservation={latestObservation}
              onSaveObservation={setLatestObservation}
              onResetObservation={() => setLatestObservation(null)}
            />
          )}
        </>
      )
    }

    render(<ObservationHarness />)
    fireEvent.change(getCondition(), { target: { value: 'Snow' } })
    fireEvent.submit(getSaveButton().closest('form'))
    expect(getLatestValue('Condition')).toBe('Snow')

    fireEvent.click(screen.getByRole('button', { name: 'Toggle form' }))
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Toggle form' }))

    expect(getLatestValue('Condition')).toBe('Snow')
    expect(screen.getByRole('status').textContent).toBe('')
  })

  test('Reset deletes the local Latest observation and restores a clean uncontrolled form', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-27T09:00:00.000Z'))
    render(<UncontrolledWeatherObservationForm cityName="Lviv" currentTemperature={21} />)
    const initialTime = getObservedAt().value

    fireEvent.change(getCondition(), { target: { value: 'Clear' } })
    fireEvent.submit(getSaveButton().closest('form'))
    expect(getLatestValue('Condition')).toBe('Clear')
    fireEvent.input(getTemperature(), { target: { value: '' } })
    fireEvent.change(getPrecipitation(), { target: { value: 'Heavy' } })
    fireEvent.change(getNotes(), { target: { value: 'Windy' } })
    fireEvent.submit(getSaveButton().closest('form'))
    expect(screen.getByText('Select a condition.')).toBeTruthy()
    expect(screen.getByText('Enter a temperature.')).toBeTruthy()
    vi.setSystemTime(new Date('2026-08-27T10:00:00.000Z'))
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    expect(getCondition().value).toBe('')
    expect(getTemperature().value).toBe('21')
    expect(getObservedAt().value).not.toBe(initialTime)
    expect(getPrecipitation().value).toBe('None')
    expect(getNotes().value).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('')
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()
    expect(document.activeElement).toBe(getCondition())
  })

  test('delegates managed Reset to the owner and the cleared card does not return after remount', () => {
    const onResetObservation = vi.fn()

    function ManagedObservationHarness() {
      const [latestObservation, setLatestObservation] = React.useState({
        city: 'Lviv',
        condition: 'Fog',
        temperature: 12,
        observedAt: '2026-08-27T09:00',
        precipitation: 'None',
        notes: '',
      })
      const [showForm, setShowForm] = React.useState(true)

      function handleResetObservation() {
        onResetObservation()
        setLatestObservation(null)
      }

      return (
        <>
          <button type="button" onClick={() => setShowForm((visible) => !visible)}>Toggle managed form</button>
          {showForm && (
            <UncontrolledWeatherObservationForm
              cityName="Lviv"
              currentTemperature={21}
              latestObservation={latestObservation}
              onSaveObservation={setLatestObservation}
              onResetObservation={handleResetObservation}
            />
          )}
        </>
      )
    }

    render(<ManagedObservationHarness />)
    expect(getLatestValue('Condition')).toBe('Fog')

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onResetObservation).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Toggle managed form' }))
    fireEvent.click(screen.getByRole('button', { name: 'Toggle managed form' }))
    expect(screen.queryByRole('region', { name: 'Latest observation' })).toBeNull()
  })

  test('keeps all form fields uncontrolled across rerenders', () => {
    const { rerender } = render(
      <UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={20} />,
    )

    fireEvent.change(getCondition(), { target: { value: 'Fog' } })
    fireEvent.input(getTemperature(), { target: { value: '18.5' } })
    fireEvent.change(getObservedAt(), { target: { value: '2026-08-27T12:35' } })
    fireEvent.change(getPrecipitation(), { target: { value: 'Heavy' } })
    fireEvent.change(getNotes(), { target: { value: 'Still user-owned' } })

    rerender(<UncontrolledWeatherObservationForm cityName="Kyiv" currentTemperature={5} />)

    expect(getCondition().value).toBe('Fog')
    expect(getTemperature().value).toBe('18.5')
    expect(getObservedAt().value).toBe('2026-08-27T12:35')
    expect(getPrecipitation().value).toBe('Heavy')
    expect(getNotes().value).toBe('Still user-owned')
  })

  test('keeps helper content outside custom select controls', () => {
    render(<UncontrolledWeatherObservationForm cityName="Kharkiv" currentTemperature={20} />)
    const help = screen.getByText(TEMPERATURE_HINT)

    for (const select of [getCondition(), getPrecipitation()]) {
      const control = select.parentElement
      expect(control.classList.contains('select-control')).toBe(true)
      expect([...control.children].map((child) => child.tagName)).toEqual(['SELECT', 'svg'])
      expect(control.contains(help)).toBe(false)
    }
  })
})

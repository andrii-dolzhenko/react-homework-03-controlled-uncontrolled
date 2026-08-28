import React, { useId, useRef, useState } from 'react'

const TEMPERATURE_HINT = 'live value pre-filled; −90 to 60°C, up to one decimal place'
const TEMPERATURE_PATTERN = /^[+-]?(?:\d+(?:\.\d)?|\.\d)$/

const observationDateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function getLocalDateTimeValue() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 16)
}

function getTemperatureError(input) {
  const rawValue = input.value.trim()

  if (input.validity.badInput) return 'Enter a numeric temperature.'
  if (!rawValue) return 'Enter a temperature.'

  const temperature = Number(rawValue)
  if (!Number.isFinite(temperature)) return 'Enter a numeric temperature.'
  if (temperature < -90 || temperature > 60) return 'Enter a temperature from −90 to 60°C.'
  if (!TEMPERATURE_PATTERN.test(rawValue) || input.validity.stepMismatch) {
    return 'Use no more than one decimal place.'
  }

  return ''
}

function normalizeNegativeZero(input) {
  if (input.value.trim() && Object.is(Number(input.value), -0)) {
    input.value = '0'
  }
}

function getLiveTemperatureValue(currentTemperature) {
  if (currentTemperature === null || currentTemperature === undefined) return ''
  const numericTemperature = Number(currentTemperature)
  if (!Number.isFinite(numericTemperature)) return ''
  return Object.is(numericTemperature, -0) ? 0 : currentTemperature
}

function formatObservedAt(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : observationDateTimeFormatter.format(date)
}

function formatPrecipitation(value) {
  return value === 'None' ? 'No precipitation' : `${value} precipitation`
}

export function UncontrolledWeatherObservationForm({
  cityName,
  currentTemperature,
  latestObservation: managedLatestObservation,
  onSaveObservation,
  onResetObservation,
}) {
  const formRef = useRef(null)
  const conditionRef = useRef(null)
  const temperatureRef = useRef(null)
  const observedAtRef = useRef(null)
  const precipitationRef = useRef(null)
  const notesRef = useRef(null)
  const [localLatestObservation, setLocalLatestObservation] = useState(null)
  const [saveAnnouncement, setSaveAnnouncement] = useState(0)
  const [conditionError, setConditionError] = useState('')
  const [temperatureError, setTemperatureError] = useState('')
  const conditionId = useId()
  const conditionErrorId = useId()
  const temperatureId = useId()
  const temperatureHintId = useId()
  const temperatureErrorId = useId()
  const observedAtId = useId()
  const precipitationId = useId()
  const latestObservationTitleId = useId()
  const latestObservation = onSaveObservation ? managedLatestObservation : localLatestObservation

  function validateCondition() {
    const select = conditionRef.current
    if (!select) return false

    const nextError = select.value ? '' : 'Select a condition.'
    select.setCustomValidity(nextError)
    setConditionError(nextError)
    return !nextError
  }

  function validateTemperature({ normalize = false } = {}) {
    const input = temperatureRef.current
    if (!input) return false

    const nextError = getTemperatureError(input)
    if (!nextError && normalize) normalizeNegativeZero(input)
    input.setCustomValidity(nextError)
    setTemperatureError(nextError)
    return !nextError
  }

  function resetFormFields() {
    formRef.current?.reset()
    conditionRef.current?.setCustomValidity('')
    temperatureRef.current?.setCustomValidity('')
    setConditionError('')
    setTemperatureError('')
    if (temperatureRef.current) {
      temperatureRef.current.value = getLiveTemperatureValue(currentTemperature)
    }
    if (observedAtRef.current) {
      observedAtRef.current.value = getLocalDateTimeValue()
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (observedAtRef.current && !observedAtRef.current.value) {
      observedAtRef.current.value = getLocalDateTimeValue()
    }

    const hasValidCondition = validateCondition()
    const hasValidTemperature = validateTemperature({ normalize: true })
    if (!hasValidCondition || !hasValidTemperature) return

    const nextObservation = {
      city: cityName,
      condition: conditionRef.current?.value ?? '',
      temperature: Number(temperatureRef.current?.value ?? 0),
      observedAt: observedAtRef.current?.value ?? '',
      precipitation: precipitationRef.current?.value ?? '',
      notes: notesRef.current?.value.trim() ?? '',
    }

    if (onSaveObservation) onSaveObservation(nextObservation)
    else setLocalLatestObservation(nextObservation)
    setSaveAnnouncement((announcement) => announcement + 1)
    resetFormFields()
    conditionRef.current?.focus()
  }

  function handleReset(event) {
    event.preventDefault()
    if (onResetObservation) onResetObservation()
    else setLocalLatestObservation(null)
    setSaveAnnouncement(0)
    resetFormFields()
    conditionRef.current?.focus()
  }

  function handleTemperatureInput() {
    validateTemperature()
  }

  function handleConditionChange() {
    validateCondition()
  }

  function handleTemperatureBlur() {
    validateTemperature({ normalize: true })
  }

  return (
    <section className="observation-card" aria-labelledby="observation-title">
      <div className="section-kicker">UNCONTROLLED FORM · REFS</div>
      <h2 id="observation-title">Record a local observation</h2>
      <p className="observation-card__intro">
        Compare the forecast with what you can see in {cityName}. The browser keeps these field values in the DOM.
      </p>

      <form
        ref={formRef}
        className="observation-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="observation-form__field observation-form__field--validated">
          <label className="observation-form__field-heading" htmlFor={conditionId}>
            Condition <small>(required)</small>
          </label>
          <span className="select-control">
            <select
              ref={conditionRef}
              id={conditionId}
              name="condition"
              defaultValue=""
              required
              aria-describedby={conditionError ? conditionErrorId : undefined}
              aria-invalid={Boolean(conditionError)}
              onChange={handleConditionChange}
            >
              <option value="" disabled>Select a condition</option>
              <option>Clear</option>
              <option>Partly cloudy</option>
              <option>Overcast</option>
              <option>Rain</option>
              <option>Snow</option>
              <option>Fog</option>
              <option>Thunderstorm</option>
            </select>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 9 5 5 5-5" />
            </svg>
          </span>
          <span className="observation-form__feedback" id={conditionErrorId} aria-live="polite">
            {conditionError && <span className="observation-form__error" role="alert">{conditionError}</span>}
          </span>
        </div>

        <div className="observation-form__field observation-form__field--validated">
          <label className="observation-form__field-heading" htmlFor={temperatureId}>
            Observed temperature, °C{' '}
            <small id={temperatureHintId}>({TEMPERATURE_HINT})</small>
          </label>
          <input
            ref={temperatureRef}
            id={temperatureId}
            name="temperature"
            type="text"
            inputMode="decimal"
            defaultValue={getLiveTemperatureValue(currentTemperature)}
            required
            aria-describedby={`${temperatureHintId} ${temperatureErrorId}`}
            aria-invalid={Boolean(temperatureError)}
            onInput={handleTemperatureInput}
            onBlur={handleTemperatureBlur}
          />
          <span className="observation-form__feedback" id={temperatureErrorId} aria-live="polite">
            {temperatureError && <span className="observation-form__error" role="alert">{temperatureError}</span>}
          </span>
        </div>

        <label>
          <span className="observation-form__field-heading">
            Date and time <small>(automatically set; editable)</small>
          </span>
          <input
            ref={observedAtRef}
            id={observedAtId}
            name="observedAt"
            type="datetime-local"
            defaultValue={getLocalDateTimeValue()}
            required
          />
        </label>

        <label>
          <span className="observation-form__field-heading">
            Precipitation <small>(optional; default: None)</small>
          </span>
          <span className="select-control">
            <select ref={precipitationRef} id={precipitationId} name="precipitation" defaultValue="None">
              <option>None</option>
              <option>Light</option>
              <option>Moderate</option>
              <option>Heavy</option>
            </select>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 9 5 5 5-5" />
            </svg>
          </span>
        </label>

        <label className="observation-form__notes">
          <span>Notes <small>(optional, max 200 characters)</small></span>
          <textarea ref={notesRef} name="notes" maxLength="200" rows="4" placeholder="What does the weather feel like?" />
        </label>

        <div className="observation-form__actions">
          <button className="button button--primary" type="submit">Save observation</button>
          <button className="button button--secondary" type="reset" onClick={handleReset}>Reset</button>
        </div>
      </form>

      <div
        className="observation-form__status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {saveAnnouncement > 0 && <span key={saveAnnouncement}>Observation saved.</span>}
      </div>

      {latestObservation && (
        <section className="latest-observation" aria-labelledby={latestObservationTitleId}>
          <h3 id={latestObservationTitleId}>Latest observation</h3>
          <dl className="latest-observation__details">
            <div className="latest-observation__item">
              <dt>City</dt>
              <dd>{latestObservation.city}</dd>
            </div>
            <div className="latest-observation__item">
              <dt>Date and time</dt>
              <dd>{formatObservedAt(latestObservation.observedAt)}</dd>
            </div>
            <div className="latest-observation__item">
              <dt>Condition</dt>
              <dd>{latestObservation.condition}</dd>
            </div>
            <div className="latest-observation__item">
              <dt>Observed temperature</dt>
              <dd>{latestObservation.temperature}°C</dd>
            </div>
            <div className="latest-observation__item">
              <dt>Precipitation</dt>
              <dd>{formatPrecipitation(latestObservation.precipitation)}</dd>
            </div>
            {latestObservation.notes && (
              <div className="latest-observation__item latest-observation__item--notes">
                <dt>Notes</dt>
                <dd>{latestObservation.notes}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </section>
  )
}

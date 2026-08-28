import { getGeocodingLanguage } from '../utils/geocoding'

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_RESULT_COUNT = 20
const VISIBLE_SUGGESTION_LIMIT = 8

function normalizeComparable(value) {
  return value
    .trim()
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .replace(/[’'`-]/gu, '')
    .replace(/\s+/gu, ' ')
    .toLocaleLowerCase()
}

function parseLocationQuery(query) {
  const [name = '', ...qualifierParts] = query.split(',')
  return {
    name: name.trim(),
    qualifier: qualifierParts.join(',').trim(),
  }
}

export { getGeocodingLanguage }

function featurePriority(featureCode) {
  if (featureCode === 'PPLC') return 2
  if (featureCode === 'PPLA') return 1
  return 0
}

function matchesQualifier(location, qualifier) {
  if (!qualifier) return true
  const normalizedQualifier = normalizeComparable(qualifier)
  return [location.countryCode, location.country, location.admin1]
    .filter(Boolean)
    .some((value) => {
      const normalizedValue = normalizeComparable(String(value))
      return normalizedValue === normalizedQualifier || normalizedValue.includes(normalizedQualifier)
    })
}

export function rankCitySuggestions(locations, query, limit = VISIBLE_SUGGESTION_LIMIT) {
  const { name: queryName, qualifier } = parseLocationQuery(query)
  const normalizedQueryName = normalizeComparable(queryName)
  const seenIds = new Set()
  const uniqueLocations = locations.filter((location) => {
    if (location.id === null || location.id === undefined) return true
    if (seenIds.has(location.id)) return false
    seenIds.add(location.id)
    return true
  })
  const qualifiedLocations = qualifier
    ? uniqueLocations.filter((location) => matchesQualifier(location, qualifier))
    : []
  const candidates = qualifiedLocations.length > 0 ? qualifiedLocations : uniqueLocations

  return candidates
    .map((location, apiIndex) => ({ location, apiIndex }))
    .sort((left, right) => {
      const leftExact = normalizeComparable(left.location.name) === normalizedQueryName ? 1 : 0
      const rightExact = normalizeComparable(right.location.name) === normalizedQueryName ? 1 : 0
      if (leftExact !== rightExact) return rightExact - leftExact

      const featureDifference = featurePriority(right.location.featureCode) - featurePriority(left.location.featureCode)
      if (featureDifference !== 0) return featureDifference

      const populationDifference = (right.location.population ?? 0) - (left.location.population ?? 0)
      if (populationDifference !== 0) return populationDifference
      return left.apiIndex - right.apiIndex
    })
    .slice(0, limit)
    .map(({ location }) => location)
}

function assertSuccessfulResponse(response, message) {
  if (!response.ok) {
    throw new Error(`${message} (${response.status})`)
  }
}
export async function fetchCitySuggestions(query, signal, language = getGeocodingLanguage(query)) {
  const { name } = parseLocationQuery(query)
  const parameters = new URLSearchParams({
    name,
    count: String(GEOCODING_RESULT_COUNT),
    language,
    format: 'json',
  })
  const response = await fetch(`${GEOCODING_URL}?${parameters}`, { signal })
  assertSuccessfulResponse(response, 'City search failed')
  const data = await response.json()

  const mappedLocations = (data.results ?? []).map((location) => ({
    id: location.id,
    name: location.name,
    admin1: location.admin1 ?? '',
    country: location.country ?? '',
    countryCode: location.country_code ?? '',
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    featureCode: location.feature_code ?? '',
    population: Number.isFinite(Number(location.population)) ? Number(location.population) : 0,
  }))

  return rankCitySuggestions(mappedLocations, query)
}

export async function fetchWeather(location, signal) {
  const parameters = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'precipitation',
      'weather_code',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'is_day',
    ].join(','),
    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'weather_code',
      'relative_humidity_2m',
      'wind_speed_10m',
      'surface_pressure',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'sunrise',
      'sunset',
    ].join(','),
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    timezone: 'auto',
    forecast_days: '7',
  })
  const response = await fetch(`${FORECAST_URL}?${parameters}`, { signal })
  assertSuccessfulResponse(response, 'Weather request failed')
  return response.json()
}

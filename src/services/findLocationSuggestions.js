import { fetchCitySuggestions } from './openMeteoApi'
import { getGeocodingLanguage } from '../utils/geocoding'
import { getKeyboardLayoutAlternative, transliterateUkrainian } from '../utils/keyboardLayout'

const MIN_QUERY_LENGTH = 3

function normalizeLocationName(value) {
  return value.trim().normalize('NFKC').toLocaleLowerCase()
}

export async function findLocationSuggestions(query, signal, requestSuggestions = fetchCitySuggestions) {
  const primaryLanguage = getGeocodingLanguage(query)
  let results = await requestSuggestions(query, signal, primaryLanguage)
  let layoutAlternative = ''

  if (results.length === 0 && primaryLanguage === 'uk') {
    const transliteratedQuery = transliterateUkrainian(query)
    if (transliteratedQuery && normalizeLocationName(transliteratedQuery) !== normalizeLocationName(query)) {
      results = await requestSuggestions(transliteratedQuery, signal, 'en')
    }
  }

  if (results.length === 0) {
    layoutAlternative = getKeyboardLayoutAlternative(query)
    if (layoutAlternative && layoutAlternative.length >= MIN_QUERY_LENGTH) {
      results = await requestSuggestions(
        layoutAlternative,
        signal,
        getGeocodingLanguage(layoutAlternative),
      )
    }
  }

  return { results, layoutAlternative }
}

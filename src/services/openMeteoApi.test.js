import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  fetchCitySuggestions,
  getGeocodingLanguage,
  rankCitySuggestions,
} from './openMeteoApi'

const KHARKIV = {
  id: 706483,
  name: 'Kharkiv',
  admin1: 'Kharkiv Oblast',
  country: 'Ukraine',
  countryCode: 'UA',
  latitude: 49.98,
  longitude: 36.25,
  featureCode: 'PPLA',
  population: 1431000,
}

describe('Open-Meteo geocoding helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test.each([
    ['Kharkiv', 'en'],
    ['Paris, France', 'en'],
    ['Харьков', 'ru'],
    ['Киев', 'ru'],
    ['Харків', 'uk'],
    ['Київ', 'uk'],
    ['Ґалаґанівка', 'uk'],
  ])('selects %s geocoding language', (query, language) => {
    expect(getGeocodingLanguage(query)).toBe(language)
  })

  test('requests 20 candidates and maps ranking metadata', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{
          id: KHARKIV.id,
          name: KHARKIV.name,
          admin1: KHARKIV.admin1,
          country: KHARKIV.country,
          country_code: KHARKIV.countryCode,
          latitude: KHARKIV.latitude,
          longitude: KHARKIV.longitude,
          timezone: 'Europe/Kyiv',
          feature_code: KHARKIV.featureCode,
          population: KHARKIV.population,
        }],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const [location] = await fetchCitySuggestions('Kharkiv', new AbortController().signal)
    const requestUrl = new URL(fetchMock.mock.calls[0][0])

    expect(requestUrl.searchParams.get('name')).toBe('Kharkiv')
    expect(requestUrl.searchParams.get('count')).toBe('20')
    expect(requestUrl.searchParams.get('language')).toBe('en')
    expect(location).toMatchObject({
      id: 706483,
      name: 'Kharkiv',
      featureCode: 'PPLA',
      population: 1431000,
    })
  })

  test('deduplicates by id and ranks exact major cities before API-order distractions', () => {
    const results = rankCitySuggestions([
      {
        id: 1,
        name: "Khar'kovka",
        country: 'Russia',
        countryCode: 'RU',
        featureCode: 'PPL',
        population: 1200,
      },
      KHARKIV,
      { ...KHARKIV, name: 'duplicate Kharkiv' },
      {
        id: 3,
        name: 'Kharkiv',
        country: 'United States',
        countryCode: 'US',
        featureCode: 'PPL',
        population: 40,
      },
    ], 'Kharkiv')

    expect(results[0]).toBe(KHARKIV)
    expect(results.filter(({ id }) => id === KHARKIV.id)).toHaveLength(1)
  })

  test.each([
    ['Харьков', 706483, 'Харьков'],
    ['Харків', 706483, 'Харків'],
    ['Kharkiv', 706483, 'Kharkiv'],
    ['Киев', 703448, 'Киев'],
    ['Київ', 703448, 'Київ'],
    ['Kyiv', 703448, 'Kyiv'],
    ['Львов', 702550, 'Львов'],
    ['Львів', 702550, 'Львів'],
    ['Lviv', 702550, 'Lviv'],
  ])('ranks the official Ukrainian city first for %s', (query, expectedId, localizedName) => {
    const officialCity = {
      id: expectedId,
      name: localizedName,
      country: 'Ukraine',
      countryCode: 'UA',
      featureCode: expectedId === 703448 ? 'PPLC' : 'PPLA',
      population: 700000,
    }
    const distractor = {
      id: expectedId + 1,
      name: `${localizedName}ka`,
      country: 'Russia',
      countryCode: 'RU',
      featureCode: 'PPL',
      population: 1200,
    }

    expect(rankCitySuggestions([distractor, officialCity], query)[0].id).toBe(expectedId)
  })

  test('uses country qualifiers without imposing a global country filter', () => {
    const parisFrance = {
      id: 1,
      name: 'Paris',
      country: 'France',
      countryCode: 'FR',
      featureCode: 'PPLC',
      population: 2100000,
    }
    const parisUs = {
      id: 2,
      name: 'Paris',
      country: 'United States',
      countryCode: 'US',
      featureCode: 'PPLA',
      population: 25000,
    }

    expect(rankCitySuggestions([parisUs, parisFrance], 'Paris, France')[0]).toBe(parisFrance)
    expect(rankCitySuggestions([parisFrance, parisUs], 'Paris, US')[0]).toBe(parisUs)
  })
})

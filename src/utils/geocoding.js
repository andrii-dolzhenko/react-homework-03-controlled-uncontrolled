export function getGeocodingLanguage(query) {
  if (/[іїєґ]/iu.test(query)) return 'uk'
  if (/\p{Script=Cyrillic}/u.test(query)) return 'ru'
  return 'en'
}

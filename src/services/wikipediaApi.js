const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php'

export async function fetchCityInformation(cityName, signal) {
  const parameters = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `intitle:${cityName}`,
    gsrnamespace: '0',
    gsrlimit: '1',
    prop: 'extracts|pageimages|info',
    exintro: '1',
    explaintext: '1',
    piprop: 'thumbnail',
    pithumbsize: '1000',
    inprop: 'url',
    redirects: '1',
    origin: '*',
    format: 'json',
  })
  const response = await fetch(`${WIKIPEDIA_API_URL}?${parameters}`, { signal })

  if (!response.ok) {
    throw new Error(`City information request failed (${response.status})`)
  }

  const data = await response.json()
  const page = Object.values(data.query?.pages ?? {})[0]
  if (!page) return null

  return {
    title: page.title,
    summary: page.extract ?? '',
    imageUrl: page.thumbnail?.source ?? '',
    articleUrl: page.fullurl ?? '',
  }
}

const CYRILLIC_TO_LATIN = {
  й: 'q', ц: 'w', у: 'e', к: 'r', е: 't', н: 'y', г: 'u', ш: 'i', щ: 'o', з: 'p',
  х: '[', ї: ']', ф: 'a', і: 's', в: 'd', а: 'f', п: 'g', р: 'h', о: 'j', л: 'k',
  д: 'l', ж: ';', є: "'", я: 'z', ч: 'x', с: 'c', м: 'v', и: 'b', т: 'n', ь: 'm',
  б: ',', ю: '.', ё: '`', ы: 's', э: "'", ъ: ']',
}
const LATIN_TO_CYRILLIC = Object.fromEntries(
  Object.entries(CYRILLIC_TO_LATIN).map(([cyrillic, latin]) => [latin, cyrillic]),
)

const UKRAINIAN_TO_LATIN = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'y',
  і: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '',
}

const UKRAINIAN_CONTEXTUAL = {
  є: ['ye', 'ie'],
  ї: ['yi', 'i'],
  й: ['y', 'i'],
  ю: ['yu', 'iu'],
  я: ['ya', 'ia'],
}

function preserveCase(source, replacement) {
  return source === source.toUpperCase() ? replacement.toUpperCase() : replacement
}

function preserveTransliterationCase(source, replacement) {
  if (source !== source.toLocaleUpperCase('uk') || !replacement) return replacement
  return replacement[0].toUpperCase() + replacement.slice(1)
}

function remap(value, map) {
  return [...value]
    .map((character) => {
      const replacement = map[character.toLowerCase()]
      return replacement ? preserveCase(character, replacement) : character
    })
    .join('')
}

export function getKeyboardLayoutAlternative(query) {
  const hasCyrillic = /[а-яіїєёъыэ]/iu.test(query)
  const hasLatin = /[a-z]/iu.test(query)

  if (hasCyrillic && !hasLatin) return remap(query, CYRILLIC_TO_LATIN)
  if (hasLatin && !hasCyrillic) return remap(query, LATIN_TO_CYRILLIC)
  return ''
}

export function transliterateUkrainian(query) {
  let startsWord = true

  return [...query]
    .map((character) => {
      const lowerCharacter = character.toLocaleLowerCase('uk')
      const contextualReplacement = UKRAINIAN_CONTEXTUAL[lowerCharacter]
      const replacement = contextualReplacement
        ? contextualReplacement[startsWord ? 0 : 1]
        : UKRAINIAN_TO_LATIN[lowerCharacter]

      if (replacement === undefined) {
        startsWord = /[\s,./()-]/u.test(character)
        return character
      }

      const transliterated = preserveTransliterationCase(character, replacement)
      startsWord = false
      return transliterated
    })
    .join('')
    .replace(/[ʼ’']/gu, '')
}

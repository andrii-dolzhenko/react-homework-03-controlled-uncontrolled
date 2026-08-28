import { describe, expect, test } from 'vitest'
import { transliterateUkrainian } from './keyboardLayout'

describe('Ukrainian transliteration', () => {
  test.each([
    ['Харків', 'Kharkiv'],
    ['Київ', 'Kyiv'],
    ['Львів', 'Lviv'],
    ['Єнакієве', 'Yenakiieve'],
  ])('transliterates %s to %s', (query, transliterated) => {
    expect(transliterateUkrainian(query)).toBe(transliterated)
  })
})

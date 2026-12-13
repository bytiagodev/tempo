import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/lib/contrast'
import { colourPairings, colourTokens } from '@/pages/designSystem/colourTokens'

const stylesheet = readFileSync('src/index.css', 'utf8')
const themeBlock = stylesheet.slice(
  stylesheet.indexOf('@theme {'),
  stylesheet.indexOf('@utility'),
)
const themeColours = [
  ...themeBlock.matchAll(/--color-([a-z-]+): (#[0-9a-f]{6});/g),
].map(([, token, hex]) => ({ token, hex }))

describe('colourTokens', () => {
  it('shows every colour of the theme with its real value', () => {
    expect(colourTokens.map(({ token, hex }) => ({ token, hex }))).toEqual(
      expect.arrayContaining(themeColours),
    )
    expect(colourTokens).toHaveLength(themeColours.length)
  })
})

describe('colourPairings', () => {
  it.each(colourPairings)(
    '$name is readable',
    ({ foreground, background, minimum }) => {
      expect(stylesheet).toContain(foreground)
      expect(stylesheet).toContain(background)
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(
        minimum,
      )
    },
  )
})

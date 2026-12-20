import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./**/*.{ts,tsx,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

describe('adventure removal', () => {
  it('leaves zero Adventure references in source', () => {
    const hits = Object.entries(sources)
      .filter(([path]) => !path.endsWith('adventureRemoved.test.ts'))
      .filter(([, text]) => /adventure/i.test(text))
      .map(([path]) => path)
    expect(hits).toEqual([])
  })
})

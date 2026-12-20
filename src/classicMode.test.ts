import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

describe('classic mode selection', () => {
  it('never wires the Blitz spotlight selector into Classic Mode', () => {
    const classic = sources['./ClassicMode.tsx']
    expect(classic).toBeTruthy()
    expect(classic).not.toMatch(/pickSpotlight/)
    expect(classic).toMatch(/selected: null/)
    expect(classic).toMatch(/ClassicMenu/)
  })
})

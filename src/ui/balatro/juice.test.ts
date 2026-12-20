import { describe, expect, it } from 'vitest'
import {
  digitQuiver,
  flameIntensity,
  flameScrollSpeed,
  heatBand,
  idleFloat,
  juiceRotation,
  juiceScale,
  pitchScale,
  swirlAmount,
} from './juice'

describe('balatro juice_up math', () => {
  it('squashes instantly at t = 0', () => {
    expect(juiceScale(0, 0.4)).toBeCloseTo(0.76)
    expect(juiceScale(0, 0.6)).toBeCloseTo(0.64)
    expect(juiceRotation(0, 0.4, 1)).toBe(0)
  })

  it('settles back to rest at 0.4s', () => {
    expect(juiceScale(0.4, 0.4)).toBe(1)
    expect(juiceRotation(0.4, 0.6, -1)).toBe(0)
  })

  it('follows the damped sine wobble between squash and rest', () => {
    const t = 0.12
    const amount = 0.4
    const expectedScale = 1 + amount * Math.sin(50.8 * t) * ((0.4 - t) / 0.4) ** 3
    const expectedRot = 0.6 * amount * Math.sin(40.8 * t) * ((0.4 - t) / 0.4) ** 2
    expect(juiceScale(t, amount)).toBeCloseTo(expectedScale)
    expect(juiceRotation(t, amount, 1)).toBeCloseTo(expectedRot)
    expect(juiceRotation(t, amount, -1)).toBeCloseTo(-expectedRot)
  })
})

describe('balatro flame intensity mapping', () => {
  it('maps streak multipliers onto the requested flame intensities', () => {
    expect(flameIntensity(1)).toBe(0)
    expect(flameIntensity(2)).toBe(0)
    expect(flameIntensity(3)).toBe(0.4)
    expect(flameIntensity(5)).toBe(1)
    expect(flameIntensity(8)).toBe(2)
    expect(flameIntensity(10)).toBe(3)
  })

  it('raises swirl, scroll speed, and heat band with the multiplier', () => {
    expect(heatBand(2)).toBe(1)
    expect(heatBand(4)).toBe(2)
    expect(heatBand(6)).toBe(3)
    expect(heatBand(8)).toBe(4)
    expect(swirlAmount(10)).toBeGreaterThan(swirlAmount(1))
    expect(flameScrollSpeed(8)).toBeGreaterThan(flameScrollSpeed(3))
  })
})

describe('balatro readout helpers', () => {
  it('escalates hit pitch by 0.016 per streak step and stays flat on the first hit', () => {
    expect(pitchScale(1)).toBeCloseTo(1)
    expect(pitchScale(2)).toBeCloseTo(1.016)
    expect(pitchScale(8)).toBeCloseTo(1.112)
    expect(pitchScale(0)).toBeCloseTo(1)
  })

  it('bobs idle digits and scales quiver with digit count', () => {
    expect(idleFloat(0, 0)).toBeCloseTo(0)
    expect(digitQuiver(9)).toBe(0)
    expect(digitQuiver(48920)).toBe(4)
  })
})

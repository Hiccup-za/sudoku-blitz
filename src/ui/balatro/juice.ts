export const JUICE_DURATION = 0.4

export function juiceScale(t: number, amount: number): number {
  if (t <= 0) return 1 - 0.6 * amount
  if (t >= JUICE_DURATION) return 1
  return 1 + amount * Math.sin(50.8 * t) * ((JUICE_DURATION - t) / JUICE_DURATION) ** 3
}

export function juiceRotation(t: number, amount: number, sign: 1 | -1): number {
  if (t <= 0 || t >= JUICE_DURATION) return 0
  const rAmt = sign * 0.6 * amount
  return rAmt * Math.sin(40.8 * t) * ((JUICE_DURATION - t) / JUICE_DURATION) ** 2
}

export function flameIntensity(multiplier: number): number {
  if (multiplier <= 2) return 0
  if (multiplier === 3) return 0.4
  if (multiplier === 4) return 0.7
  if (multiplier === 5) return 1
  if (multiplier === 6) return 1.35
  if (multiplier === 7) return 1.7
  if (multiplier === 8) return 2
  if (multiplier === 9) return 2.5
  return 3
}

export function heatBand(multiplier: number): 1 | 2 | 3 | 4 {
  if (multiplier >= 8) return 4
  if (multiplier >= 5) return 3
  if (multiplier >= 3) return 2
  return 1
}

export const HEAT_PALETTES: Record<1 | 2 | 3 | 4, [string, string, string]> = {
  1: ['#1b2830', '#16324a', '#0e1c28'],
  2: ['#24183a', '#3a1d62', '#160f28'],
  3: ['#3a1418', '#6a1c22', '#220c10'],
  4: ['#4a220c', '#8a3a10', '#3a1408'],
}

export function swirlAmount(multiplier: number): number {
  const band = heatBand(multiplier)
  if (band === 1) return 0.18
  if (band === 2) return 0.38
  if (band === 3) return 0.62
  return 0.92
}

export function flameScrollSpeed(multiplier: number): number {
  return 0.55 + flameIntensity(multiplier) * 0.42
}

export function pitchScale(streak: number): number {
  return 1 + 0.016 * Math.max(0, streak - 1)
}

export function idleFloat(t: number, charIndex: number): number {
  return 1.2 * Math.sin(2.666 * t + 200 * charIndex)
}

export function digitQuiver(value: number): number {
  if (value <= 0) return 0
  return Math.floor(Math.log10(value))
}

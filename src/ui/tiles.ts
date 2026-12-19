import type { TileStyle } from '../game/prefs'

export const TILE_COLORS = [
  '',
  '#e23b3b',
  '#f08a2a',
  '#3db7e0',
  '#2bb3a8',
  '#3cb86a',
  '#e85a9a',
  '#3d6fe0',
  '#d46be8',
  '#8b5cf6',
]

export const MIDNIGHT_COLORS = [
  '',
  '#9a4d52',
  '#a56d42',
  '#4d8496',
  '#3f7d78',
  '#4d7d62',
  '#8d5a74',
  '#4d6496',
  '#7d5a8d',
  '#65548d',
]

export function tileFill(style: TileStyle, digit: number): string | undefined {
  if (!digit) return undefined
  if (style === 'color') return TILE_COLORS[digit]
  if (style === 'midnight') return MIDNIGHT_COLORS[digit]
  return undefined
}

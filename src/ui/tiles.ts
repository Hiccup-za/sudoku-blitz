import type { TileStyle } from '../game/prefs'
import type { CSSProperties } from 'react'

export const TILE_COLORS = [
  '',
  '#F42C3D',
  '#FF7A00',
  '#FFB800',
  '#00C2FF',
  '#3B66FF',
  '#8B3DFF',
  '#FF2E93',
  '#FF5C8A',
  '#00D4AA',
]

export const TILE_DEEP = [
  '',
  '#9A1020',
  '#A34400',
  '#A87400',
  '#0077A3',
  '#1E3CB8',
  '#5418B8',
  '#B01062',
  '#B02852',
  '#00856C',
]

export function tileFill(style: TileStyle, digit: number): string | undefined {
  if (!digit || style === 'classic') return undefined
  return TILE_COLORS[digit]
}

export function tileVars(style: TileStyle, digit: number): CSSProperties | undefined {
  if (!digit || style === 'classic') return undefined
  return {
    background: TILE_COLORS[digit],
    ['--tile' as string]: TILE_COLORS[digit],
    ['--tile-deep' as string]: TILE_DEEP[digit],
  }
}

import type { TileStyle } from '../game/prefs'

export const TILE_COLORS = [
  '',
  '#B31D1E',
  '#EC7024',
  '#289CBE',
  '#249B85',
  '#1D7A2F',
  '#DE1D67',
  '#3A54B4',
  '#E862E8',
  '#7A219B',
]

export function tileFill(style: TileStyle, digit: number): string | undefined {
  if (!digit || style === 'classic') return undefined
  return TILE_COLORS[digit]
}

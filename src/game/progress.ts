import type { GameState } from './state'

export function fillProgress(game: Pick<GameState, 'puzzle' | 'values'>): {
  filled: number
  total: number
  pct: number
} {
  let total = 0
  let filled = 0
  for (let i = 0; i < game.puzzle.length; i++) {
    if (game.puzzle[i]) continue
    total++
    if (game.values[i]) filled++
  }
  return {
    filled,
    total,
    pct: total === 0 ? 100 : Math.round((filled / total) * 100),
  }
}

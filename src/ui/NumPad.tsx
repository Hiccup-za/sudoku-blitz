import { remainingOf, type GameState } from '../game/state'
import type { TileStyle } from '../game/prefs'
import { TILE_COLORS } from './tiles'

export function NumPad(props: {
  game: GameState
  style: TileStyle
  onDigit: (digit: number) => void
}) {
  const remaining = remainingOf(props.game)
  const digits = Array.from({ length: props.game.size }, (_, i) => i + 1)
  const firstRow = props.game.size === 9 ? digits.slice(0, 5) : digits.slice(0, Math.ceil(props.game.size / 2))
  const secondRow = props.game.size === 9 ? digits.slice(5) : digits.slice(Math.ceil(props.game.size / 2))

  const renderDigit = (digit: number) => {
    const left = Math.max(0, remaining[digit] ?? 0)
    const color = props.style === 'color' ? TILE_COLORS[digit] : '#2a2f3a'
    return (
      <button
        key={digit}
        className={`pad-btn ${left <= 0 ? 'done' : ''}`}
        onClick={() => props.onDigit(digit)}
        aria-label={`${digit}, ${left} remaining`}
      >
        <span className="chip-stack" aria-hidden="true">
          {Array.from({ length: left }, (_, i) => (
            <span key={i} className="chip" style={{ background: color }} />
          ))}
        </span>
        <span className="pad-tile" style={{ background: color }}>
          {digit}
        </span>
      </button>
    )
  }

  return (
    <div className="numpad">
      <div className="pad-row">{firstRow.map(renderDigit)}</div>
      <div className="pad-row">{secondRow.map(renderDigit)}</div>
    </div>
  )
}

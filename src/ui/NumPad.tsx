import { remainingForBoard } from '../game/board'
import type { BoardSize } from '../engine/mini'
import type { TileStyle } from '../game/prefs'
import type { Rejection } from './hooks'
import { TILE_COLORS, TILE_DEEP } from './tiles'

export function NumPad(props: {
  size: BoardSize
  values: number[]
  style: TileStyle
  rejection?: Rejection | null
  onDigit: (digit: number) => void
}) {
  const remaining = remainingForBoard(props.values, props.size)
  const digits = Array.from({ length: props.size }, (_, i) => i + 1)
  const firstRow = props.size === 9 ? digits.slice(0, 5) : digits.slice(0, Math.ceil(props.size / 2))
  const secondRow = props.size === 9 ? digits.slice(5) : digits.slice(Math.ceil(props.size / 2))

  const renderDigit = (digit: number) => {
    const left = Math.max(0, remaining[digit] ?? 0)
    const color = props.style === 'classic' ? '#d7dcff' : TILE_COLORS[digit]
    const deep = props.style === 'classic' ? '#6d7399' : TILE_DEEP[digit]
    const rejected = props.rejection?.digit === digit ? props.rejection : null
    return (
      <button
        key={digit}
        className={`pad-btn ${left <= 0 ? 'done' : ''} ${rejected ? 'rejected' : ''}`}
        onClick={() => props.onDigit(digit)}
        disabled={left <= 0}
        aria-label={`${digit}, ${left} remaining`}
      >
        <span className="chip-stack" aria-hidden="true">
          {Array.from({ length: left }, (_, i) => (
            <span key={i} className="chip" style={{ background: color }} />
          ))}
        </span>
        <span
          key={rejected ? rejected.id : 'idle'}
          className="pad-tile"
          style={{
            background: color,
            ['--tile-deep' as string]: deep,
          }}
        >
          {digit}
        </span>
      </button>
    )
  }

  return (
    <div className={`numpad ${props.style}`}>
      <div className="pad-row">{firstRow.map(renderDigit)}</div>
      <div className="pad-row">{secondRow.map(renderDigit)}</div>
    </div>
  )
}

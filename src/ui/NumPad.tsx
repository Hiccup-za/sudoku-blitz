import { remainingOf, type GameState } from '../game/state'

export function NumPad(props: { game: GameState; onDigit: (digit: number) => void }) {
  const remaining = remainingOf(props.game)
  return (
    <div className="numpad">
      {Array.from({ length: 9 }, (_, i) => {
        const digit = i + 1
        const left = remaining[digit]
        return (
          <button
            key={digit}
            className={`pad-btn ${left <= 0 ? 'done' : ''}`}
            onClick={() => props.onDigit(digit)}
          >
            <b>{digit}</b>
            <small>{Math.max(0, left)}</small>
          </button>
        )
      })}
    </div>
  )
}

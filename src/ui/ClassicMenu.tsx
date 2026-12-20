import { DIFFICULTIES, type Difficulty } from '../engine/types'
import { formatTime } from '../game/state'

const LABELS: Record<Difficulty, string> = {
  easy: 'EASY',
  medium: 'MEDIUM',
  hard: 'HARD',
  ultra: 'ULTRA HARD',
}

export function ClassicMenu(props: {
  times: Partial<Record<Difficulty, number | null>>
  onBack: () => void
  onPick: (difficulty: Difficulty) => void
}) {
  return (
    <div className="classic-menu">
      <button className="classic-back" onClick={props.onBack} aria-label="Back">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M14.8 5.2 8 12l6.8 6.8 1.6-1.6L11.2 12l5.2-5.2z" />
        </svg>
      </button>
      <div className="classic-menu-emblem" aria-hidden="true">
        <i>2</i>
        <i>8</i>
        <i>5</i>
      </div>
      <h1>CLASSIC MODE</h1>
      <div className="classic-diff-stack">
        {DIFFICULTIES.map((difficulty) => {
          const time = props.times[difficulty]
          return (
            <button
              key={difficulty}
              className={`classic-diff-btn ${difficulty}`}
              onClick={() => props.onPick(difficulty)}
            >
              <span>{LABELS[difficulty]}</span>
              {time != null && <em>{formatTime(time)}</em>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

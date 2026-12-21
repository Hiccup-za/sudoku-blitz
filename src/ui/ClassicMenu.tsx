import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from '../engine/types'
import { BackIcon } from './icons'

export type MenuEntry = { label: 'Resume' | 'Best'; detail: string } | null

export function ClassicMenu(props: {
  timed: boolean
  entries: Record<Difficulty, MenuEntry>
  onTimed: (timed: boolean) => void
  onBack: () => void
  onPick: (difficulty: Difficulty) => void
}) {
  return (
    <div className="classic-menu">
      <button className="classic-back" onClick={props.onBack} aria-label="Back">
        <BackIcon />
      </button>
      <div className="classic-lead">
      <div className="classic-menu-emblem" aria-hidden="true">
        <i>2</i>
        <i>8</i>
        <i>5</i>
      </div>
      <h1>CLASSIC MODE</h1>
      <div className="timing">
        <div className="segmented wide" role="group" aria-label="Timing">
          <button className={props.timed ? 'active' : ''} aria-pressed={props.timed} onClick={() => props.onTimed(true)}>
            Timed
          </button>
          <button className={props.timed ? '' : 'active'} aria-pressed={!props.timed} onClick={() => props.onTimed(false)}>
            Untimed
          </button>
        </div>
        <p>{props.timed ? 'Beat your best time.' : 'No clock. Take as long as you like.'}</p>
      </div>
      </div>
      <div className="classic-diff-stack">
        {DIFFICULTIES.map((difficulty) => {
          const entry = props.entries[difficulty]
          return (
            <button
              key={difficulty}
              className={`classic-diff-btn ${difficulty}`}
              onClick={() => props.onPick(difficulty)}
            >
              <span>{DIFFICULTY_LABEL[difficulty].toUpperCase()}</span>
              {entry && (
                <em>
                  {entry.label} <b>{entry.detail}</b>
                </em>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

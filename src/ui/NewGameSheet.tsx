import { DIFFICULTY_LABEL, type Difficulty } from '../engine/types'
import { fillProgress } from '../game/progress'
import { formatTime, type GameState } from '../game/state'
import { modeStats, type StatsMap } from '../game/stats'
import { MiniGridIcon } from './icons'

export function NewGameSheet(props: {
  game: GameState | null
  stats: StatsMap
  onClose: () => void
  onResume: () => void
  onFree: (difficulty: Difficulty) => void
  onMini: (size: 4 | 6) => void
}) {
  const progress = props.game && !props.game.completed ? fillProgress(props.game) : null

  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="New game">
        <div className="sheet-header">
          <h2>New Game</h2>
          <button className="sheet-close" onClick={props.onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="sheet-body">
          {props.game && !props.game.completed && progress && (
            <button className="continue-card" onClick={props.onResume}>
              <div>
                <strong>Continue</strong>
                <span>
                  {props.game.kind === 'daily'
                    ? 'Daily'
                    : props.game.kind === 'mini'
                      ? `${props.game.size}×${props.game.size}`
                      : DIFFICULTY_LABEL[props.game.difficulty]}{' '}
                  · {formatTime(props.game.elapsedMs)} · {progress.pct}%
                </span>
                <span className="progress-track">
                  <span style={{ width: `${progress.pct}%` }} />
                </span>
              </div>
              <span className="gold-btn">Resume</span>
            </button>
          )}

          <p className="section-label">Classic 9×9</p>
          <div className="diff-grid">
            {(['easy', 'medium', 'hard', 'ultra'] as Difficulty[]).map((difficulty) => {
              const stats = modeStats(props.stats, difficulty)
              return (
                <button key={difficulty} className={`diff-card ${difficulty}`} onClick={() => props.onFree(difficulty)}>
                  <strong>{DIFFICULTY_LABEL[difficulty]}</strong>
                  <span>
                    {stats.solved} solved
                    {stats.bestMs != null ? ` · ${formatTime(stats.bestMs)}` : ''}
                  </span>
                </button>
              )
            })}
          </div>

          <p className="section-label">Shorter Puzzles</p>
          <div className="mini-row">
            {([4, 6] as const).map((size) => (
              <button key={size} className="mini-card" onClick={() => props.onMini(size)}>
                <MiniGridIcon size={size} />
                <strong>{size}×{size}</strong>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

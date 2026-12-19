import { dailyDifficulty } from '../engine/daily'
import { DIFFICULTY_LABEL, type Difficulty } from '../engine/types'
import type { DailyMap } from '../game/calendar'
import { fillProgress } from '../game/progress'
import { formatTime, type GameState } from '../game/state'
import { modeStats, type StatsMap } from '../game/stats'
import { CrownIcon, MiniGridIcon } from './icons'

const DIFF_COPY: Record<Difficulty, string> = {
  easy: 'Singles and clean scanning',
  medium: 'Pairs and locked candidates',
  hard: 'Triples and X-Wing patterns',
  ultra: 'Wings, fish, and deep logic',
}

const PIPS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3, ultra: 4 }

export function NewGameSheet(props: {
  game: GameState | null
  todayKey: string
  dailyMap: DailyMap
  stats: StatsMap
  onClose: () => void
  onResume: () => void
  onDaily: () => void
  onFree: (difficulty: Difficulty) => void
  onMini: (size: 4 | 6) => void
}) {
  const progress = props.game && !props.game.completed ? fillProgress(props.game) : null
  const todayDiff = dailyDifficulty(props.todayKey)
  const todayRecord = props.dailyMap[props.todayKey]
  const dateLabel = new Date(`${props.todayKey}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <div className="sheet new-game-sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="New game">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>New Game</h2>
          <p className="muted">Pick up a puzzle or start a fresh board.</p>
        </div>

        {props.game && !props.game.completed && progress && (
          <button className="continue-card" onClick={props.onResume}>
            <div>
              <span className="mode-pill">
                {props.game.kind === 'daily'
                  ? 'Daily'
                  : props.game.kind === 'mini'
                    ? `${props.game.size}×${props.game.size}`
                    : DIFFICULTY_LABEL[props.game.difficulty]}
              </span>
              <strong>Continue Current Puzzle</strong>
              <span className="muted">
                {formatTime(props.game.elapsedMs)} · {progress.pct}% filled
              </span>
              <span className="progress-track">
                <span style={{ width: `${progress.pct}%` }} />
              </span>
            </div>
            <span className="resume-chip">Resume</span>
          </button>
        )}

        <button className="daily-banner" onClick={props.onDaily}>
          <span className="daily-banner-crown">
            <CrownIcon />
          </span>
          <span className="daily-banner-copy">
            <strong>Today’s Daily Challenge</strong>
            <span>
              {dateLabel} · <em className={`diff-badge ${todayDiff}`}>{DIFFICULTY_LABEL[todayDiff]}</em>
            </span>
            <span className="muted">
              {todayRecord?.status === 'completed'
                ? `Solved · ${formatTime(todayRecord.elapsedMs)}`
                : todayRecord?.status === 'in-progress'
                  ? 'In progress'
                  : 'Unsolved'}
            </span>
          </span>
          <span className="resume-chip gold">Play Daily</span>
        </button>

        <p className="section-label">Classic 9×9</p>
        <div className="diff-grid">
          {(['easy', 'medium', 'hard', 'ultra'] as Difficulty[]).map((difficulty) => {
            const stats = modeStats(props.stats, difficulty)
            return (
              <button
                key={difficulty}
                className={`diff-card ${difficulty}`}
                onClick={() => props.onFree(difficulty)}
              >
                <span className="diff-card-top">
                  <strong>{DIFFICULTY_LABEL[difficulty]}</strong>
                  <span className="pips" aria-label={`${PIPS[difficulty]} of 4`}>
                    {Array.from({ length: 4 }, (_, i) => (
                      <i key={i} className={i < PIPS[difficulty] ? 'on' : ''} />
                    ))}
                  </span>
                </span>
                <span>{DIFF_COPY[difficulty]}</span>
                <span className="stat-badge">
                  {stats.solved} solved
                  {stats.bestMs != null ? ` · Best ${formatTime(stats.bestMs)}` : ''}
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
              <span>
                <strong>{size}×{size}</strong>
                <span>{size === 4 ? 'Quick warm-up' : 'Short puzzle'}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

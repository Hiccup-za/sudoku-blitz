import { useEffect, useState, type ReactNode } from 'react'
import { baseScore, multiplierForStreak, SPEED_WINDOW_MS, speedTier } from '../engine/blitz'
import { formatTime, type GameState } from '../game/state'
import { BackIcon, OptionsIcon, PauseIcon, SoundIcon } from './icons'

function IconButton(props: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button className="icon-btn" onClick={props.onClick} aria-label={props.label}>
      {props.children}
    </button>
  )
}

/** Fixed-width characters, so the clock does not wobble as it counts. */
function Clock({ text, low }: { text: string; low?: boolean }) {
  return (
    <strong className={`clock ${low ? 'low' : ''}`} role="timer" aria-label={text}>
      {[...text].map((char, index) => (
        <span key={index} className={char === ':' ? 'colon' : ''}>
          {char}
        </span>
      ))}
    </strong>
  )
}

/** What the next correct digit is worth. It drops as the speed bonus runs out. */
function NextHit(props: { round: number; streak: number; paused: boolean; readSpeed: () => number }) {
  const { paused, readSpeed, round } = props
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const read = () => setElapsed(Math.min(SPEED_WINDOW_MS, readSpeed()))
    const first = window.setTimeout(read, 0)
    if (paused) return () => window.clearTimeout(first)
    const id = window.setInterval(() => {
      read()
      if (readSpeed() >= SPEED_WINDOW_MS) window.clearInterval(id)
    }, 100)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [paused, readSpeed, round])
  const tier = speedTier(elapsed)
  const points = baseScore(tier) * multiplierForStreak(props.streak + 1)
  return (
    <div className={`next-hit ${tier}`}>
      <span>
        Next <b>+{points.toLocaleString()}</b>
      </span>
      <i aria-hidden="true">
        <em style={{ transform: `scaleX(${1 - elapsed / SPEED_WINDOW_MS})` }} />
      </i>
    </div>
  )
}

export function BlitzHeader(props: {
  title: string
  score: number
  streak: number
  timed: boolean
  clock: string
  clockLow: boolean
  clockPct: number
  round: number
  readSpeed: () => number
  sound: boolean
  paused: boolean
  onSound: () => void
  onPause: () => void
}) {
  return (
    <header className="play-head">
      <div className="play-bar">
        <IconButton label={props.sound ? 'Turn sound off' : 'Turn sound on'} onClick={props.onSound}>
          <SoundIcon on={props.sound} />
        </IconButton>
        {props.timed ? <Clock text={props.clock} low={props.clockLow} /> : <span className="play-title">{props.title}</span>}
        <IconButton label="Pause" onClick={props.onPause}>
          <PauseIcon />
        </IconButton>
      </div>
      {props.timed && (
        <div className={`time-left ${props.clockLow ? 'low' : ''}`} aria-hidden="true">
          <i style={{ transform: `scaleX(${props.clockPct / 100})` }} />
        </div>
      )}
      <div className="score-line">
        <strong key={props.score} className="score" aria-label={`Score ${props.score.toLocaleString()}`}>
          {props.score.toLocaleString()}
        </strong>
        <NextHit round={props.round} streak={props.streak} paused={props.paused} readSpeed={props.readSpeed} />
      </div>
    </header>
  )
}

export interface Notice {
  text: string
  bad: boolean
}

export function ClassicHeader(props: {
  title: string
  game: GameState
  notice: Notice | null
  onBack: () => void
  onOptions: () => void
  onPause: () => void
}) {
  const { game, notice } = props
  const left = game.values.filter((value) => !value).length
  const toGo = `${left} to go`
  const mistakes = `${game.mistakes} ${game.mistakes === 1 ? 'mistake' : 'mistakes'}`
  return (
    <header className="play-head">
      <div className="play-bar with-options">
        <IconButton label="Back to difficulty" onClick={props.onBack}>
          <BackIcon />
        </IconButton>
        <span className="play-title">{props.title}</span>
        <IconButton label="Options" onClick={props.onOptions}>
          <OptionsIcon />
        </IconButton>
        <IconButton label="Pause" onClick={props.onPause}>
          <PauseIcon />
        </IconButton>
      </div>
      <div className="score-line">
        {game.timed ? <Clock text={formatTime(game.elapsedMs)} /> : <strong className="score">{toGo}</strong>}
        <p className={`status ${notice?.bad ? 'bad' : ''}`} role="status">
          {notice ? notice.text : game.timed ? `${toGo}, ${mistakes}` : mistakes}
        </p>
      </div>
    </header>
  )
}

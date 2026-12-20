import { useEffect, useState } from 'react'
import { PauseIcon } from './icons'
import { DynaText } from './balatro/DynaText'
import { MarqueeCanvas } from './balatro/MarqueeCanvas'
import { useJuiceUp } from './balatro/useJuiceUp'

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 9.2h3.1L12 5.4v13.2L7.1 14.8H4V9.2Z" />
      {on ? (
        <path fill="currentColor" d="M15.1 8.2a4.4 4.4 0 0 1 0 7.6l-1-1.5a2.6 2.6 0 0 0 0-4.6l1-1.5Zm2.3-2.3a7.2 7.2 0 0 1 0 12.2l-1-1.5a5.4 5.4 0 0 0 0-9.2l1-1.5Z" />
      ) : (
        <path fill="currentColor" d="m15.2 9.1 1.3-1.3 1.4 1.4 1.4-1.4 1.3 1.3-1.4 1.4 1.4 1.4-1.3 1.3-1.4-1.4-1.4 1.4-1.3-1.3 1.4-1.4-1.4-1.4Z" />
      )}
    </svg>
  )
}

function GainPop({ amount, token, tone }: { amount: number; token: number; tone: 'chips' | 'mult' }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!token || amount <= 0) return
    setVisible(true)
    const id = window.setTimeout(() => setVisible(false), 800)
    return () => window.clearTimeout(id)
  }, [token, amount])
  if (!visible) return null
  return <span className={`gain-pop ${tone}`}>+{amount.toLocaleString()}</span>
}

export function BalatroMarquee(props: {
  modeLabel: string
  score: number
  multiplier: number
  scoreJuice: number
  multJuice: number
  multAmount: number
  gained: number
  timed: boolean
  clock: string
  clockLow: boolean
  clockPct: number
  spotlightAt: number
  sound: boolean
  paused: boolean
  onSound: () => void
  onPause: () => void
}) {
  const scorePose = useJuiceUp(props.scoreJuice, 0.4)
  const multPose = useJuiceUp(props.multJuice, props.multAmount)
  const scoreText = props.score.toLocaleString()

  return (
    <div className={`balatro-marquee ${props.timed ? '' : 'casual'} ${props.multiplier >= 8 ? 'overdrive' : ''}`}>
      <MarqueeCanvas multiplier={props.multiplier} flames={false} />
      <div className="marquee-utility">
        <span className="marquee-mode">{props.modeLabel}</span>
        <div className={`marquee-clock ${props.clockLow ? 'low' : ''}`}>
          {props.timed && <strong>{props.clock}</strong>}
          {props.timed && (
            <i className="time-fuse">
              <em style={{ width: `${props.clockPct}%` }} />
            </i>
          )}
          <b className="speed-window" key={props.spotlightAt}>
            <em />
          </b>
        </div>
        <div className="marquee-actions">
          <button className="marquee-btn" onClick={props.onSound} aria-label={props.sound ? 'Sound on' : 'Sound off'}>
            <SoundIcon on={props.sound} />
          </button>
          <button className="marquee-btn" onClick={props.onPause} aria-label={props.paused ? 'Resume' : 'Pause'}>
            <PauseIcon />
          </button>
        </div>
      </div>
      <div className="balatro-tray">
        <div className="tray-plate" aria-hidden="true" />
        <div
          className="balatro-box chips"
          style={{ transform: `scale(${scorePose.scale}) rotate(${scorePose.rot}rad)` }}
        >
          <div className="balatro-face">
            <DynaText text={scoreText} value={props.score} pulse={props.scoreJuice} />
          </div>
          <GainPop amount={props.gained} token={props.scoreJuice} tone="chips" />
        </div>
        <span className="balatro-x" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            <path
              d="M8.2 6.4 16 14.2l7.8-7.8 3.6 3.6L19.6 16l7.8 7.8-3.6 3.6L16 17.8l-7.8 7.8-3.6-3.6L12.4 16 4.6 8.2z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div
          className="balatro-box mult"
          style={{ transform: `scale(${multPose.scale}) rotate(${multPose.rot}rad)` }}
        >
          <div className="balatro-face">
            <DynaText text={String(props.multiplier)} value={props.multiplier} pulse={props.multJuice} />
          </div>
        </div>
      </div>
      <MarqueeCanvas multiplier={props.multiplier} flames />
    </div>
  )
}

export function ClassicMarquee(props: {
  difficulty: string
  timer: string
  filled: number
  total: number
  notesOn: boolean
  hintGlow: boolean
  canUndo: boolean
  onHome: () => void
  onUndo: () => void
  onErase: () => void
  onNotes: () => void
  onPause: () => void
  onHint: () => void
  onNewGame: () => void
  onThemes: () => void
}) {
  return (
    <div className="balatro-marquee classic-marquee">
      <MarqueeCanvas multiplier={1} flames={false} />
      <div className="marquee-utility">
        <button className="marquee-mode" onClick={props.onHome}>CLASSIC</button>
        <span className="classic-diff">{props.difficulty}</span>
        <div className="marquee-actions">
          <button className="marquee-btn" onClick={props.onUndo} disabled={!props.canUndo} aria-label="Undo">
            <UndoGlyph />
          </button>
          <button className="marquee-btn" onClick={props.onErase} aria-label="Erase">
            <EraseGlyph />
          </button>
          <button className={`marquee-btn ${props.notesOn ? 'on' : ''}`} onClick={props.onNotes} aria-label="Notes">
            <NotesGlyph />
          </button>
          <button className="marquee-btn" onClick={props.onPause} aria-label="Pause">
            <PauseIcon />
          </button>
        </div>
      </div>
      <div className="balatro-tray classic-tray">
        <div className="tray-plate" aria-hidden="true" />
        <div className="balatro-box chips">
          <div className="balatro-face classic-face">
            <DynaText text={props.timer} value={0} pulse={0} />
          </div>
        </div>
        <div className="balatro-box progress">
          <div className="balatro-face classic-face">
            <DynaText text={`${props.filled}/${props.total}`} value={props.filled} pulse={props.filled} />
          </div>
        </div>
      </div>
      <div className="classic-tools">
        <button className={props.hintGlow ? 'on' : ''} onClick={props.onHint}>HINT</button>
        <button onClick={props.onNewGame}>NEW</button>
        <button onClick={props.onThemes}>STYLE</button>
      </div>
    </div>
  )
}

function UndoGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7.2 8.2H14a5 5 0 1 1 0 10H9.2v-1.8H14a3.2 3.2 0 1 0 0-6.4H7.2l2.3 2.3-1.3 1.3L3.6 9.3l4.6-4.6 1.3 1.3-2.3 2.2Z" />
    </svg>
  )
}

function EraseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M15.4 4.6 20 9.2a1.6 1.6 0 0 1 0 2.3l-7.4 7.4H7.2L3.4 15a1.6 1.6 0 0 1 0-2.3l9.7-9.7a1.6 1.6 0 0 1 2.3 0ZM8 16.9h3.8l5.7-5.7-3.8-3.8L8 13.1v3.8Z" />
    </svg>
  )
}

function NotesGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 17.3V20h2.7l9.7-9.7-2.7-2.7L4 17.3Zm15.7-9.1a.8.8 0 0 0 0-1.1l-1.8-1.8a.8.8 0 0 0-1.1 0l-1.5 1.5 2.9 2.9 1.5-1.5Z" />
    </svg>
  )
}

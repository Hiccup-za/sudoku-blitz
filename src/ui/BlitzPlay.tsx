import { useEffect, useMemo, useRef, useState } from 'react'
import { generatePuzzleAsync } from '../engine/client'
import {
  applyCorrectHit,
  applyWrongHit,
  blitzHeat,
  createScoreState,
  generateDailyBlitzPuzzle,
  pickSpotlight,
  speedLabel,
  tickClock,
  zoneWaveCells,
  type BlitzScoreState,
} from '../engine/blitz'
import { createGame, type GameState } from '../game/state'
import {
  playBlitzHit,
  playBlitzWrong,
  playBoardClear,
  playFeverSwell,
  playZoneClear,
} from '../game/blitzSound'
import { Board } from './Board'
import { BlitzJuice, type ScorePopup } from './BlitzJuice'
import { PauseIcon } from './icons'
import { NumPad } from './NumPad'

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function BlitzPlay(props: {
  mode: 'sprint' | 'daily'
  dateKey?: string
  seed: number
  sound: boolean
  onSound: (on: boolean) => void
  onHome: () => void
  onFinish: (state: BlitzScoreState) => void
  onDailyClear?: () => void
}) {
  const [loading, setLoading] = useState(true)
  const [boardIndex, setBoardIndex] = useState(0)
  const [game, setGame] = useState<GameState | null>(null)
  const [score, setScore] = useState<BlitzScoreState>(() => createScoreState())
  const [paused, setPaused] = useState(false)
  const [spotlightAt, setSpotlightAt] = useState(() => Date.now())
  const [slamIndex, setSlamIndex] = useState<number | null>(null)
  const [shake, setShake] = useState(false)
  const [zoneWave, setZoneWave] = useState<number[] | null>(null)
  const [thump, setThump] = useState(false)
  const [scorePop, setScorePop] = useState(false)
  const [burst, setBurst] = useState<{ x: number; y: number; digit: number; fever: boolean } | null>(null)
  const [popups, setPopups] = useState<ScorePopup[]>([])
  const [displayScore, setDisplayScore] = useState(0)
  const popupId = useRef(1)
  const boardRef = useRef<HTMLDivElement>(null)
  const finished = useRef(false)
  const gameRef = useRef<GameState | null>(null)
  const scoreRef = useRef(score)
  const spotlightAtRef = useRef(spotlightAt)

  const heat = props.mode === 'daily' ? 0 : blitzHeat(score.boardsCleared, score.streak, score.cellsCleared)
  const spotlight = useMemo(() => {
    if (!game) return null
    return pickSpotlight(game.values, game.solution, heat)
  }, [game, heat])

  useEffect(() => {
    let cancelled = false
    async function deal(index: number) {
      setLoading(true)
      const puzzle =
        props.mode === 'daily' && props.dateKey
          ? generateDailyBlitzPuzzle(props.dateKey)
          : await generatePuzzleAsync(
              index <= 1 ? 'easy' : index <= 3 ? 'medium' : index <= 5 ? 'hard' : 'ultra',
              (props.seed + index * 0x9e3779b9) >>> 0,
            )
      if (cancelled) return
      const next = createGame({
        id: `blitz:${props.mode}:${index}`,
        kind: props.mode === 'daily' ? 'daily' : 'free',
        dateKey: props.dateKey,
        difficulty: puzzle.difficulty,
        size: 9,
        puzzle: puzzle.puzzle,
        solution: puzzle.solution,
      })
      const target = pickSpotlight(next.values, next.solution, 0)
      const dealt = { ...next, selected: target?.index ?? next.selected }
      gameRef.current = dealt
      setGame(dealt)
      const landed = Date.now()
      spotlightAtRef.current = landed
      setSpotlightAt(landed)
      setLoading(false)
    }
    void deal(boardIndex)
    return () => {
      cancelled = true
    }
  }, [boardIndex, props.mode, props.dateKey, props.seed])

  useEffect(() => {
    if (paused || loading || finished.current) return
    const id = window.setInterval(() => {
      setScore((current) => {
        const next = tickClock(current, 200)
        scoreRef.current = next
        return next
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [paused, loading])

  const onFinish = props.onFinish
  useEffect(() => {
    if (score.timeMs > 0 || finished.current || loading) return
    finished.current = true
    onFinish(score)
  }, [score, loading, onFinish])

  useEffect(() => {
    if (!game || !import.meta.env.DEV) return
    ;(window as Window & { __blitz?: { solution: number[]; values: number[]; spotlight: number | null } }).__blitz = {
      solution: game.solution,
      values: game.values,
      spotlight: spotlight?.index ?? null,
    }
  }, [game, spotlight])

  useEffect(() => {
    if (displayScore === score.score) return
    const id = window.setInterval(() => {
      setDisplayScore((current) => {
        const delta = score.score - current
        if (Math.abs(delta) < 8) return score.score
        return current + Math.ceil(delta * 0.28)
      })
    }, 30)
    return () => window.clearInterval(id)
  }, [score.score, displayScore])

  function cellPoint(index: number): { x: number; y: number } {
    const cell = boardRef.current?.querySelectorAll('.cell')[index]
    const host = boardRef.current?.getBoundingClientRect()
    const rect = cell?.getBoundingClientRect()
    if (!cell || !host || !rect) return { x: 160, y: 160 }
    return { x: rect.left - host.left + rect.width / 2, y: rect.top - host.top + rect.height / 2 }
  }

  function place(digit: number, index: number) {
    const currentGame = gameRef.current
    const currentScore = scoreRef.current
    if (!currentGame || paused || finished.current || currentGame.givens[index] || currentGame.values[index]) return
    if (digit !== currentGame.solution[index]) {
      const nextScore = applyWrongHit(currentScore)
      scoreRef.current = nextScore
      setScore(nextScore)
      setShake(true)
      window.setTimeout(() => setShake(false), 280)
      playBlitzWrong(props.sound)
      return
    }
    const values = currentGame.values.slice()
    values[index] = digit
    const elapsed = Date.now() - spotlightAtRef.current
    const result = applyCorrectHit(currentScore, elapsed, values, index)
    scoreRef.current = result.state
    setScore(result.state)
    const nextHeat = props.mode === 'daily' ? 0 : blitzHeat(result.state.boardsCleared, result.state.streak, result.state.cellsCleared)
    const nextTarget = pickSpotlight(values, currentGame.solution, nextHeat)
    const nextGame = { ...currentGame, values, selected: nextTarget?.index ?? index }
    gameRef.current = nextGame
    setGame(nextGame)
    const landed = Date.now()
    spotlightAtRef.current = landed
    setSpotlightAt(landed)
    setSlamIndex(index)
    window.setTimeout(() => setSlamIndex(null), 280)
    const point = cellPoint(index)
    setBurst({ ...point, digit, fever: result.state.fever })
    const popup: ScorePopup = {
      id: popupId.current++,
      x: point.x,
      y: point.y,
      text: `+${result.gained.toLocaleString()}`,
      label: speedLabel(result.tier),
    }
    setPopups([popup])
    window.setTimeout(() => setPopups((current) => current.filter((item) => item.id !== popup.id)), 700)
    playBlitzHit(props.sound, result.state.streak, result.state.fever)
    if (result.feverStarted) playFeverSwell(props.sound)
    if (result.gained >= 1000 || result.tier === 'blitz') {
      setScorePop(true)
      window.setTimeout(() => setScorePop(false), 180)
    }
    if (result.state.fever || result.zones) {
      setThump(true)
      window.setTimeout(() => setThump(false), 180)
    }
    if (result.zones) {
      playZoneClear(props.sound)
      setZoneWave(zoneWaveCells(values, index))
      window.setTimeout(() => setZoneWave(null), 560)
    }
    if (result.boardClear) {
      playBoardClear(props.sound)
      if (props.mode === 'daily') {
        props.onDailyClear?.()
        finished.current = true
        props.onFinish(result.state)
        return
      }
      window.setTimeout(() => setBoardIndex((current) => current + 1), 420)
    }
  }

  function onDigit(digit: number) {
    const currentGame = gameRef.current
    if (!currentGame) return
    const index = currentGame.selected != null && !currentGame.givens[currentGame.selected] && !currentGame.values[currentGame.selected]
      ? currentGame.selected
      : spotlight?.index
    if (index == null) return
    place(digit, index)
  }

  function onSelect(index: number) {
    const currentGame = gameRef.current
    if (!currentGame || currentGame.givens[index] || currentGame.values[index]) return
    const nextGame = { ...currentGame, selected: index }
    gameRef.current = nextGame
    setGame(nextGame)
    const landed = Date.now()
    spotlightAtRef.current = landed
    setSpotlightAt(landed)
  }

  if (loading || !game) return <div className="loading">Dealing a Blitz board…</div>

  const clockPct = Math.max(0, Math.min(100, (score.timeMs / 90_000) * 100))

  return (
    <div className={`blitz-play ${score.fever ? 'fever' : ''} ${thump ? 'thump' : ''}`}>
      <div className="blitz-hud">
        <div className={`blitz-score ${scorePop ? 'pop' : ''}`}>
          <strong>{displayScore.toLocaleString()}</strong>
          <span className="mult-pill">×{score.multiplier}</span>
        </div>
        <div className={`blitz-clock ${score.timeMs < 15000 ? 'low' : ''}`}>
          <strong>{formatClock(score.timeMs)}</strong>
          <i style={{ width: `${clockPct}%` }} />
        </div>
        <div className="blitz-hud-actions">
          <button className="hud-btn" onClick={() => props.onSound(!props.sound)} aria-label={props.sound ? 'Sound on' : 'Sound off'}>
            {props.sound ? '♪' : '∅'}
          </button>
          <button className="hud-btn" onClick={() => setPaused((value) => !value)} aria-label={paused ? 'Resume' : 'Pause'}>
            <PauseIcon />
          </button>
        </div>
      </div>

      <div className="blitz-board" ref={boardRef}>
        <Board
          game={{ ...game, selected: game.selected ?? spotlight?.index ?? null }}
          style="color"
          highlightMatches={false}
          armedDigit={null}
          spotlight={spotlight?.index ?? null}
          slamIndex={slamIndex}
          fever={score.fever}
          zoneWave={zoneWave}
          onSelect={onSelect}
        />
        <BlitzJuice burst={burst} popups={popups} />
      </div>

      <NumPad size={9} values={game.values} style="color" armedDigit={null} shake={shake} onDigit={onDigit} />

      {paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>Paused</h2>
            <button className="cta-btn" onClick={() => setPaused(false)}>Resume</button>
            <button className="ghost-btn" onClick={props.onHome}>Home</button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  claimAnalyticsMount,
  endGameSession,
  releaseAnalyticsMount,
  startGameSession,
  updateGameSessionStats,
  type AnalyticsMode,
  type GameEndStats,
} from '../analytics'
import { generatePuzzleAsync } from '../engine/client'
import {
  applyCorrectHit,
  applyWrongHit,
  blitzHeat,
  createCasualScoreState,
  createScoreState,
  generateDailyBlitzPuzzle,
  blitzSpotlightProfile,
  pickSpotlight,
  runExpired,
  speedLabel,
  tickClock,
  zoneWaveCells,
  type BlitzScoreState,
  type LastMove,
} from '../engine/blitz'
import { loadBlitzBest } from '../game/blitzStore'
import { loadDailyMap } from '../game/calendar'
import { createGame, type GameState } from '../game/state'
import { browserStore } from '../game/storage'
import { monthTrophyProgress } from '../game/trophies'
import {
  playBlitzHit,
  playBlitzWrong,
  playBoardClear,
  playFeverSwell,
  playZoneClear,
} from '../game/blitzSound'
import { ArcadeFX, type ArcadeBurst, type ArcadeCallout } from './ArcadeFX'
import { BalatroMarquee } from './BalatroMarquee'
import { Board } from './Board'
import { NumPad } from './NumPad'
import { TILE_COLORS } from './tiles'

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function heatClass(multiplier: number): string {
  if (multiplier >= 8) return 'heat-4'
  if (multiplier >= 5) return 'heat-3'
  if (multiplier >= 3) return 'heat-2'
  return 'heat-1'
}

function analyticsMode(mode: 'sprint' | 'daily' | 'casual'): AnalyticsMode {
  return mode === 'sprint' ? 'blitz' : mode
}

function dailyTrophy(dateKey: string): GameEndStats['trophy'] {
  const year = Number(dateKey.slice(0, 4))
  const month = Number(dateKey.slice(5, 7))
  return monthTrophyProgress(loadDailyMap(browserStore()), year, month).tier
}

function blitzSessionStats(
  mode: 'sprint' | 'daily' | 'casual',
  dateKey: string | undefined,
  score: { score: number; boardsCleared: number; cellsCleared: number; maxStreak: number },
  mistakes: number,
): GameEndStats {
  const analytics = analyticsMode(mode)
  const stats: GameEndStats = {
    score: score.score,
    boards_cleared: score.boardsCleared,
    cells_filled: score.cellsCleared,
    mistakes,
    best_streak: score.maxStreak,
  }
  if (analytics === 'blitz') stats.is_new_best = score.score > loadBlitzBest(browserStore()).score
  if (analytics === 'daily' && dateKey) {
    stats.daily_date = dateKey
    stats.trophy = dailyTrophy(dateKey)
  }
  return stats
}

export function BlitzPlay(props: {
  mode: 'sprint' | 'daily' | 'casual'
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
  const timed = props.mode !== 'casual'
  const [score, setScore] = useState<BlitzScoreState>(() => (props.mode === 'casual' ? createCasualScoreState() : createScoreState()))
  const [paused, setPaused] = useState(false)
  const [spotlightAt, setSpotlightAt] = useState(() => Date.now())
  const [slamIndex, setSlamIndex] = useState<number | null>(null)
  const [wrongIndex, setWrongIndex] = useState<number | null>(null)
  const [shake, setShake] = useState(false)
  const [zoneWave, setZoneWave] = useState<number[] | null>(null)
  const [thump, setThump] = useState(false)
  const [scoreJuice, setScoreJuice] = useState(0)
  const [multJuice, setMultJuice] = useState(0)
  const [multAmount, setMultAmount] = useState(0.4)
  const [gained, setGained] = useState(0)
  const [bursts, setBursts] = useState<ArcadeBurst[]>([])
  const [callouts, setCallouts] = useState<ArcadeCallout[]>([])
  const fxId = useRef(1)
  const boardRef = useRef<HTMLDivElement>(null)
  const playRef = useRef<HTMLDivElement>(null)
  const finished = useRef(false)
  const gameRef = useRef<GameState | null>(null)
  const scoreRef = useRef(score)
  const spotlightAtRef = useRef(spotlightAt)
  const lastMoveRef = useRef<LastMove | null>(null)
  const [lastMove, setLastMove] = useState<LastMove | null>(null)
  const mistakesRef = useRef(0)
  const sessionStarted = useRef(false)

  function syncSessionStats() {
    const stats = blitzSessionStats(props.mode, props.dateKey, scoreRef.current, mistakesRef.current)
    updateGameSessionStats(stats)
    return stats
  }

  function finishSession(reason: 'completed' | 'abandoned') {
    if (!sessionStarted.current) return
    endGameSession(reason, syncSessionStats())
    sessionStarted.current = false
  }

  const heat = props.mode === 'daily' ? 0 : blitzHeat(score.boardsCleared, score.streak, score.cellsCleared)
  const spotlight = useMemo(() => {
    if (!game) return null
    const profile = blitzSpotlightProfile(props.mode, heat, game.difficulty)
    return pickSpotlight(game.values, game.solution, lastMove, profile, heat)
  }, [game, heat, lastMove, props.mode])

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
      lastMoveRef.current = null
      setLastMove(null)
      const profile = blitzSpotlightProfile(props.mode, 0, next.difficulty)
      const target = pickSpotlight(next.values, next.solution, null, profile, 0)
      const dealt = { ...next, selected: target?.index ?? null }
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
    if (!timed || paused || loading || finished.current) return
    const id = window.setInterval(() => {
      setScore((current) => {
        const next = tickClock(current, 200)
        scoreRef.current = next
        return next
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [paused, loading, timed])

  const onFinish = props.onFinish
  useEffect(() => {
    const epoch = claimAnalyticsMount()
    return () => releaseAnalyticsMount(epoch)
  }, [])

  useEffect(() => {
    if (loading || !game || finished.current) return
    if (!sessionStarted.current) {
      startGameSession(
        {
          mode: analyticsMode(props.mode),
          daily_date: props.mode === 'daily' ? props.dateKey : undefined,
        },
        { resumeIfActive: true },
      )
      sessionStarted.current = true
    }
    syncSessionStats()
  }, [loading, game, props.mode, props.dateKey, score])

  useEffect(() => {
    if (!runExpired(score.timeMs, timed) || finished.current || loading) return
    finished.current = true
    finishSession('completed')
    onFinish(score)
  }, [score, loading, onFinish, timed])

  useEffect(() => {
    if (!game || !import.meta.env.DEV) return
    ;(window as Window & { __blitz?: { solution: number[]; values: number[]; spotlight: number | null } }).__blitz = {
      solution: game.solution,
      values: game.values,
      spotlight: spotlight?.index ?? null,
    }
  }, [game, spotlight])

  function cellPoint(index: number): { x: number; y: number } {
    const cell = boardRef.current?.querySelectorAll('.cell')[index]
    const host = playRef.current?.getBoundingClientRect()
    const rect = cell?.getBoundingClientRect()
    if (!cell || !host || !rect) return { x: 180, y: 280 }
    return { x: rect.left - host.left + rect.width / 2, y: rect.top - host.top + rect.height / 2 }
  }

  function pushCallout(callout: Omit<ArcadeCallout, 'id'>, life = 820) {
    const item = {
      ...callout,
      id: fxId.current++,
      x: Math.min(330, Math.max(58, callout.x)),
      y: Math.max(108, callout.y),
    }
    setCallouts([item])
    window.setTimeout(() => setCallouts((current) => current.filter((entry) => entry.id !== item.id)), life)
  }

  function place(digit: number, index: number) {
    const currentGame = gameRef.current
    const currentScore = scoreRef.current
    if (!currentGame || paused || finished.current || currentGame.givens[index] || currentGame.values[index]) return
    if (digit !== currentGame.solution[index]) {
      const nextScore = applyWrongHit(currentScore, { timed })
      mistakesRef.current += 1
      scoreRef.current = nextScore
      setScore(nextScore)
      syncSessionStats()
      setWrongIndex(index)
      setShake(true)
      window.setTimeout(() => setShake(false), 280)
      window.setTimeout(() => setWrongIndex(null), 320)
      const point = cellPoint(index)
      if (timed) pushCallout({ x: point.x, y: point.y, stamp: '-3s', tone: 'red' }, 700)
      playBlitzWrong(props.sound)
      return
    }
    const values = currentGame.values.slice()
    values[index] = digit
    const elapsed = Date.now() - spotlightAtRef.current
    const result = applyCorrectHit(currentScore, elapsed, values, index, { timed })
    scoreRef.current = result.state
    setScore(result.state)
    setGained(result.gained)
    setScoreJuice((value) => value + 1)
    if (result.state.multiplier !== currentScore.multiplier || result.zones) {
      setMultAmount(0.6)
      setMultJuice((value) => value + 1)
    }
    const placed = { index, digit }
    lastMoveRef.current = placed
    setLastMove(placed)
    const nextHeat = props.mode === 'daily' ? 0 : blitzHeat(result.state.boardsCleared, result.state.streak, result.state.cellsCleared)
    const profile = blitzSpotlightProfile(props.mode, nextHeat, currentGame.difficulty)
    const nextTarget = pickSpotlight(values, currentGame.solution, placed, profile, nextHeat)
    const nextGame = { ...currentGame, values, selected: nextTarget?.index ?? index }
    gameRef.current = nextGame
    setGame(nextGame)
    const landed = Date.now()
    spotlightAtRef.current = landed
    setSpotlightAt(landed)
    setSlamIndex(index)
    window.setTimeout(() => setSlamIndex(null), 320)
    const point = cellPoint(index)
    const burst: ArcadeBurst = {
      id: fxId.current++,
      x: point.x,
      y: point.y,
      color: TILE_COLORS[digit] || '#FFB800',
      fever: result.state.fever,
    }
    setBursts((current) => [...current.slice(-4), burst])
    const stamp =
      result.boardClear
        ? 'BOARD JACKPOT!'
        : result.zones
          ? timed
            ? 'ZONE CLEAR +5s!'
            : 'ZONE CLEAR!'
          : result.feverStarted
            ? 'OVERDRIVE!'
            : result.state.streak >= 5
              ? result.tier === 'blitz'
                ? 'BLITZ!'
                : 'ON FIRE!'
              : speedLabel(result.tier)
    pushCallout({
      x: point.x,
      y: point.y - 8,
      stamp,
      score: `+${result.gained.toLocaleString()}`,
      tone: result.state.fever || result.zones ? 'gold' : result.tier === 'blitz' ? 'magenta' : 'cyan',
    })
    playBlitzHit(props.sound, result.state.streak, result.state.fever)
    if (result.feverStarted) playFeverSwell(props.sound)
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
        finishSession('completed')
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

  if (loading || !game) return <div className="loading">DEALING THE ARENA…</div>

  const clockPct = Math.max(0, Math.min(100, (score.timeMs / 90_000) * 100))
  const heatTone = heatClass(score.multiplier)

  return (
    <div
      ref={playRef}
      className={`blitz-play ${heatTone} ${score.fever ? 'fever' : ''} ${thump ? 'thump' : ''}`}
    >
      <ArcadeFX bursts={bursts} callouts={callouts} fever={score.fever} />
      <BalatroMarquee
        modeLabel={props.mode === 'daily' ? 'DAILY' : timed ? 'BLITZ' : 'CASUAL'}
        score={score.score}
        multiplier={score.multiplier}
        scoreJuice={scoreJuice}
        multJuice={multJuice}
        multAmount={multAmount}
        gained={gained}
        timed={timed}
        clock={formatClock(score.timeMs)}
        clockLow={timed && score.timeMs < 15000}
        clockPct={clockPct}
        spotlightAt={spotlightAt}
        sound={props.sound}
        paused={paused}
        onSound={() => props.onSound(!props.sound)}
        onPause={() => setPaused((value) => !value)}
      />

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
          wrongIndex={wrongIndex}
          onSelect={onSelect}
        />
      </div>

      <NumPad size={9} values={game.values} style="color" armedDigit={null} shake={shake} onDigit={onDigit} />

      {paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>PAUSED</h2>
            <button className="cta-btn" onClick={() => setPaused(false)}>RESUME</button>
            {!timed && (
              <button
                className="ghost-btn"
                onClick={() => {
                  finished.current = true
                  finishSession('completed')
                  props.onFinish(scoreRef.current)
                }}
              >
                END RUN
              </button>
            )}
            <button
              className="ghost-btn"
              onClick={() => {
                finishSession('abandoned')
                props.onHome()
              }}
            >
              HOME
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

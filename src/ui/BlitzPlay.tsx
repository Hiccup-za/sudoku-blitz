import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  BLITZ_START_MS,
  blitzBoardDifficulty,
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
import { Board } from './Board'
import { ComboRow } from './ComboRow'
import { useFlash, useKeydown, usePageHidden, useRejection } from './hooks'
import { NumPad } from './NumPad'
import { BlitzHeader } from './PlayHeader'
import { TILE_COLORS } from './tiles'

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

const TITLES = { sprint: 'Blitz', daily: 'Daily Blitz', casual: 'Casual Blitz' }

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
  onDailyClear?: (elapsedMs: number) => void
}) {
  const [loading, setLoading] = useState(true)
  const [boardIndex, setBoardIndex] = useState(0)
  const [game, setGame] = useState<GameState | null>(null)
  const timed = props.mode !== 'casual'
  const [score, setScore] = useState<BlitzScoreState>(() => (props.mode === 'casual' ? createCasualScoreState() : createScoreState()))
  const [paused, setPaused] = useState(false)
  const [round, setRound] = useState(0)
  const [slamIndex, flashSlam] = useFlash<number>(320)
  const [rejection, reject] = useRejection()
  const [zoneWave, flashZoneWave] = useFlash<number[]>(560)
  const [thump, flashThump] = useFlash<boolean>(180)
  const [lostStreak, flashLostStreak] = useFlash<number>(420)
  const [bursts, setBursts] = useState<ArcadeBurst[]>([])
  const [callouts, setCallouts] = useState<ArcadeCallout[]>([])
  const fxId = useRef(1)
  const boardRef = useRef<HTMLDivElement>(null)
  const playRef = useRef<HTMLDivElement>(null)
  const finished = useRef(false)
  const gameRef = useRef<GameState | null>(null)
  const scoreRef = useRef(score)
  const playedMs = useRef(0)
  const speedWatch = useRef<{ banked: number; since: number | null }>({ banked: 0, since: null })
  const [lastMove, setLastMove] = useState<LastMove | null>(null)
  const mistakesRef = useRef(0)
  const sessionStarted = useRef(false)

  /** Time since the last digit landed, not counting pauses. It sets the speed bonus. */
  const readSpeed = useCallback(() => {
    const { banked, since } = speedWatch.current
    return banked + (since == null ? 0 : performance.now() - since)
  }, [])

  const restartSpeed = useCallback(() => {
    speedWatch.current = { banked: 0, since: performance.now() }
    setRound((value) => value + 1)
  }, [])

  function pause(next: boolean) {
    if (next === paused || finished.current) return
    speedWatch.current = { banked: readSpeed(), since: next ? null : performance.now() }
    setPaused(next)
  }

  usePageHidden(() => pause(true))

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
          : await generatePuzzleAsync(blitzBoardDifficulty(index), (props.seed + index * 0x9e3779b9) >>> 0)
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
      setLastMove(null)
      const profile = blitzSpotlightProfile(props.mode, 0, next.difficulty)
      const target = pickSpotlight(next.values, next.solution, null, profile, 0)
      const dealt = { ...next, selected: target?.index ?? null }
      gameRef.current = dealt
      setGame(dealt)
      restartSpeed()
      setLoading(false)
    }
    void deal(boardIndex)
    return () => {
      cancelled = true
    }
  }, [boardIndex, props.mode, props.dateKey, props.seed, restartSpeed])

  useEffect(() => {
    if (paused || loading || finished.current) return
    // Measure real time. Browsers slow intervals down, so counting ticks would run late.
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const delta = now - last
      last = now
      playedMs.current += delta
      if (!timed) return
      const next = tickClock(scoreRef.current, delta)
      scoreRef.current = next
      setScore(next)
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
  }, [loading, game, props.mode, props.dateKey])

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
    const width = playRef.current?.clientWidth ?? 390
    const item = {
      ...callout,
      id: fxId.current++,
      x: Math.min(width - 60, Math.max(60, callout.x)),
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
      reject(index, digit)
      if (currentScore.streak > 0) flashLostStreak(currentScore.streak)
      const point = cellPoint(index)
      pushCallout({ x: point.x, y: point.y - 14, stamp: timed ? '-3s' : `Not ${digit}`, tone: 'red' })
      playBlitzWrong(props.sound)
      return
    }
    const values = currentGame.values.slice()
    values[index] = digit
    const result = applyCorrectHit(currentScore, readSpeed(), values, index, { timed })
    scoreRef.current = result.state
    setScore(result.state)
    const placed = { index, digit }
    setLastMove(placed)
    const nextHeat = props.mode === 'daily' ? 0 : blitzHeat(result.state.boardsCleared, result.state.streak, result.state.cellsCleared)
    const profile = blitzSpotlightProfile(props.mode, nextHeat, currentGame.difficulty)
    const nextTarget = pickSpotlight(values, currentGame.solution, placed, profile, nextHeat)
    const nextGame = { ...currentGame, values, selected: nextTarget?.index ?? index }
    gameRef.current = nextGame
    setGame(nextGame)
    restartSpeed()
    flashSlam(index)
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
      flashThump(true)
    }
    if (result.zones) {
      playZoneClear(props.sound)
      flashZoneWave(zoneWaveCells(values, index))
    }
    if (result.boardClear) {
      playBoardClear(props.sound)
      if (props.mode === 'daily') {
        props.onDailyClear?.(playedMs.current)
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

  const onSelect = useCallback((index: number) => {
    const currentGame = gameRef.current
    if (!currentGame || currentGame.givens[index] || currentGame.values[index]) return
    // Picking a cell does not restart the speed bonus, or re-tapping would refill it.
    const nextGame = { ...currentGame, selected: index }
    gameRef.current = nextGame
    setGame(nextGame)
  }, [])

  useKeydown((event) => {
    if (event.key === 'Escape' || event.key.toLowerCase() === 'p') pause(!paused)
    else if (!paused && /^[1-9]$/.test(event.key)) onDigit(Number(event.key))
  })

  const spotlightIndex = spotlight?.index ?? null
  const boardGame = useMemo(
    () => (game ? { ...game, paused, selected: game.selected ?? spotlightIndex } : null),
    [game, paused, spotlightIndex],
  )
  const comboRow = useMemo(
    () => (
      <ComboRow streak={score.streak} multiplier={score.multiplier} fever={score.fever} lostStreak={lostStreak ?? 0} />
    ),
    [score.streak, score.multiplier, score.fever, lostStreak],
  )

  if (!game || !boardGame) return <div className="loading">Dealing your board…</div>

  const clockPct = Math.max(0, Math.min(100, (score.timeMs / BLITZ_START_MS) * 100))

  return (
    <div ref={playRef} className={`blitz-play ${score.fever ? 'fever' : ''} ${thump ? 'thump' : ''}`}>
      <ArcadeFX bursts={bursts} callouts={callouts} fever={score.fever} />
      <BlitzHeader
        title={TITLES[props.mode]}
        score={score.score}
        streak={score.streak}
        timed={timed}
        clock={formatClock(score.timeMs)}
        clockLow={timed && score.timeMs < 15_000}
        clockPct={clockPct}
        round={round}
        readSpeed={readSpeed}
        sound={props.sound}
        paused={paused}
        onSound={() => props.onSound(!props.sound)}
        onPause={() => pause(!paused)}
      />

      <div className="blitz-board" ref={boardRef}>
        <Board
          game={boardGame}
          style="color"
          highlightMatches={false}
          spotlight={spotlightIndex}
          slamIndex={slamIndex}
          fever={score.fever}
          zoneWave={zoneWave}
          rejection={rejection}
          topRow={comboRow}
          onSelect={onSelect}
        />
      </div>

      <NumPad size={9} values={game.values} style="color" rejection={rejection} onDigit={onDigit} />

      {paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>Paused</h2>
            <button className="cta-btn" onClick={() => pause(false)}>Resume</button>
            {!timed && (
              <button
                className="ghost-btn"
                onClick={() => {
                  finished.current = true
                  finishSession('completed')
                  props.onFinish(scoreRef.current)
                }}
              >
                End run
              </button>
            )}
            <button
              className="ghost-btn"
              onClick={() => {
                finishSession('abandoned')
                props.onHome()
              }}
            >
              Home
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { dailyDifficulty } from './engine/daily'
import { generateDailyAsync, generatePuzzleAsync } from './engine/client'
import { DIFFICULTY_LABEL, type Difficulty } from './engine/types'
import {
  computeStreaks,
  isPlayableDate,
  loadDailyMap,
  localDateKey,
  MONTH_NAMES,
  monthlyCompletionCount,
  upsertDailyRecord,
  yearlyCompletionCount,
  type DailyMap,
} from './game/calendar'
import { clearGame, loadGame, loadLastGame, loadTheme, saveGame, type ThemePreference } from './game/persist'
import {
  createGame,
  dailyGameId,
  enterDigit,
  eraseCell,
  formatTime,
  freeGameId,
  giveHint,
  moveSelection,
  redo,
  selectCell,
  setPaused,
  tick,
  toggleNotesMode,
  undo,
  type GameState,
} from './game/state'
import { browserStore } from './game/storage'
import { persistTheme, watchSystemTheme } from './theme'
import { Board } from './ui/Board'
import { DailyCalendar } from './ui/DailyCalendar'
import { NumPad } from './ui/NumPad'

type View = 'home' | 'play' | 'daily'

const DIFF_COPY: Record<Difficulty, string> = {
  easy: 'Singles only',
  medium: 'Pairs & locked candidates',
  hard: 'Triples & X-Wing',
  ultra: 'Wings, fish & deep logic',
}

export default function App() {
  const store = useMemo(() => browserStore(), [])
  const todayKey = localDateKey()
  const todayYear = Number(todayKey.slice(0, 4))
  const todayMonth = Number(todayKey.slice(5, 7))

  const [view, setView] = useState<View>('home')
  const [theme, setTheme] = useState<ThemePreference>(() => loadTheme(store))
  const [game, setGame] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dailyMap, setDailyMap] = useState<DailyMap>(() => loadDailyMap(store))
  const [calendarMonth, setCalendarMonth] = useState(todayMonth)
  const [calendarMode, setCalendarMode] = useState<'month' | 'year'>('month')
  const themeRef = useRef(theme)

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => watchSystemTheme(() => themeRef.current), [])

  useEffect(() => {
    if (!game || game.paused || game.completed) return
    const id = window.setInterval(() => {
      setGame((current) => (current ? tick(current, 1000) : current))
    }, 1000)
    return () => window.clearInterval(id)
  }, [game])

  useEffect(() => {
    if (!game) return
    saveGame(store, game)
    if (game.kind === 'daily' && game.dateKey) {
      const map = upsertDailyRecord(store, {
        dateKey: game.dateKey,
        difficulty: game.difficulty,
        status: game.completed ? 'completed' : 'in-progress',
        elapsedMs: game.elapsedMs,
        completedAt: game.completed ? Date.now() : undefined,
      })
      setDailyMap((current) => {
        const prev = current[game.dateKey!]
        const next = map[game.dateKey!]
        if (
          prev?.status === next.status &&
          prev?.elapsedMs === next.elapsedMs &&
          prev?.difficulty === next.difficulty
        ) {
          return current
        }
        return { ...map }
      })
    }
  }, [game, store])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (view !== 'play' || !game) return
      const key = event.key
      const meta = event.metaKey || event.ctrlKey
      if (meta && key.toLowerCase() === 'z') {
        event.preventDefault()
        setGame((g) => (g ? (event.shiftKey ? redo(g) : undo(g)) : g))
        return
      }
      if (meta) return
      if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        event.preventDefault()
        setGame((g) => (g ? moveSelection(g, -1, 0) : g))
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        event.preventDefault()
        setGame((g) => (g ? moveSelection(g, 1, 0) : g))
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        event.preventDefault()
        setGame((g) => (g ? moveSelection(g, 0, -1) : g))
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        event.preventDefault()
        setGame((g) => (g ? moveSelection(g, 0, 1) : g))
      } else if (key >= '1' && key <= '9') {
        setGame((g) => (g ? enterDigit(g, Number(key)) : g))
      } else if (key === 'Backspace' || key === 'Delete' || key === '0') {
        event.preventDefault()
        setGame((g) => (g ? eraseCell(g) : g))
      } else if (key === 'n' || key === 'N' || key === ' ') {
        event.preventDefault()
        setGame((g) => (g ? toggleNotesMode(g) : g))
      } else if (key === 'h' || key === 'H') {
        setGame((g) => (g ? giveHint(g) : g))
      } else if (key === 'p' || key === 'P') {
        setGame((g) => (g ? setPaused(g, !g.paused) : g))
      } else if (key === 'y' || key === 'Y') {
        setGame((g) => (g ? redo(g) : g))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, game])

  const streaks = computeStreaks(dailyMap, todayKey)
  const monthDone = monthlyCompletionCount(dailyMap, todayYear, todayMonth)
  const yearDone = yearlyCompletionCount(dailyMap, todayYear)
  const lastGame = loadLastGame(store)
  const todayRecord = dailyMap[todayKey]
  const todayDiff = dailyDifficulty(todayKey)

  async function startFree(difficulty: Difficulty, fresh = false) {
    setError(null)
    const id = freeGameId(difficulty)
    if (!fresh) {
      const existing = loadGame(store, id)
      if (existing && !existing.completed) {
        setGame(existing)
        setView('play')
        return
      }
    }
    setLoading(true)
    setView('play')
    try {
      const puzzle = await generatePuzzleAsync(difficulty)
      setGame(
        createGame({
          id,
          kind: 'free',
          difficulty,
          puzzle: puzzle.puzzle,
          solution: puzzle.solution,
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate a puzzle')
    } finally {
      setLoading(false)
    }
  }

  async function startDaily(dateKey: string) {
    if (!isPlayableDate(dateKey, todayKey)) return
    setError(null)
    const id = dailyGameId(dateKey)
    const existing = loadGame(store, id)
    if (existing) {
      setGame(existing)
      setView('play')
      return
    }
    setLoading(true)
    setView('play')
    try {
      const puzzle = await generateDailyAsync(dateKey)
      setGame(
        createGame({
          id,
          kind: 'daily',
          dateKey,
          difficulty: puzzle.difficulty,
          puzzle: puzzle.puzzle,
          solution: puzzle.solution,
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate the daily puzzle')
    } finally {
      setLoading(false)
    }
  }

  function changeTheme(next: ThemePreference) {
    setTheme(next)
    persistTheme(next)
  }

  return (
    <div className="app-shell">
      <div className={`phone-frame ${view === 'play' ? 'view-play' : ''}`}>
        <header className="topbar">
          <div className="brand">
            <strong>Ninefold</strong>
            <span>Craft Sudoku</span>
          </div>
          <div className="theme-switch" role="group" aria-label="Theme">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((option) => (
              <button
                key={option}
                className={theme === option ? 'active' : ''}
                onClick={() => changeTheme(option)}
              >
                {option[0].toUpperCase() + option.slice(1)}
              </button>
            ))}
          </div>
        </header>

        {error && <div className="error-banner">{error}</div>}

        {view === 'home' && (
          <HomeView
            todayKey={todayKey}
            todayDiff={todayDiff}
            todayRecord={todayRecord}
            streaks={streaks}
            monthDone={monthDone}
            yearDone={yearDone}
            lastGame={lastGame}
            onDaily={() => startDaily(todayKey)}
            onFree={startFree}
            onContinue={() => {
              if (!lastGame) return
              setGame(lastGame)
              setView('play')
            }}
            onCalendar={() => setView('daily')}
            monthName={MONTH_NAMES[todayMonth - 1]}
          />
        )}

        {view === 'daily' && (
          <DailyCalendar
            year={todayYear}
            month={calendarMonth}
            todayKey={todayKey}
            mode={calendarMode}
            map={dailyMap}
            streaks={streaks}
            monthDone={monthlyCompletionCount(dailyMap, todayYear, calendarMonth)}
            yearDone={yearDone}
            onMode={setCalendarMode}
            onMonth={setCalendarMonth}
            onPlay={startDaily}
          />
        )}

        {view === 'play' && (
          <PlayView
            game={game}
            loading={loading}
            onChange={setGame}
            onHome={() => setView('home')}
            onNew={() => {
              if (!game) return
              if (game.kind === 'daily' && game.dateKey) {
                clearGame(store, game.id)
                startDaily(game.dateKey)
              } else startFree(game.difficulty, true)
            }}
            onCalendar={() => setView('daily')}
          />
        )}

        <nav className="bottom-nav">
          <button className={`nav-btn ${view === 'home' ? 'active' : ''}`} onClick={() => setView('home')}>
            Home
          </button>
          <button className={`nav-btn ${view === 'play' ? 'active' : ''}`} onClick={() => setView('play')}>
            Play
          </button>
          <button className={`nav-btn ${view === 'daily' ? 'active' : ''}`} onClick={() => setView('daily')}>
            Daily
          </button>
        </nav>
      </div>
    </div>
  )
}

function HomeView(props: {
  todayKey: string
  todayDiff: Difficulty
  todayRecord?: DailyMap[string]
  streaks: { current: number; longest: number }
  monthDone: number
  yearDone: number
  lastGame: GameState | null
  onDaily: () => void
  onFree: (difficulty: Difficulty) => void
  onContinue: () => void
  onCalendar: () => void
  monthName: string
}) {
  const dateLabel = new Date(`${props.todayKey}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  return (
    <>
      <section className="hero-card">
        <div className="kicker">Today’s challenge</div>
        <h2>{dateLabel}</h2>
        <p className="muted">
          {DIFFICULTY_LABEL[props.todayDiff]} · rotates by weekday · same puzzle on every device
        </p>
        <button className="primary-btn" onClick={props.onDaily}>
          {props.todayRecord?.status === 'completed'
            ? `Review daily · ${formatTime(props.todayRecord.elapsedMs)}`
            : props.todayRecord?.status === 'in-progress'
              ? 'Continue daily'
              : 'Play daily'}
        </button>
      </section>

      <div className="stat-row">
        <div className="stat">
          <b>{props.streaks.current}</b>
          <span>Streak</span>
        </div>
        <div className="stat">
          <b>{props.streaks.longest}</b>
          <span>Best</span>
        </div>
        <div className="stat">
          <b>{props.monthDone}</b>
          <span>Month</span>
        </div>
        <div className="stat">
          <b>{props.yearDone}</b>
          <span>Year</span>
        </div>
      </div>

      {props.lastGame && !props.lastGame.completed && (
        <button className="ghost-btn" onClick={props.onContinue}>
          Continue {props.lastGame.kind === 'daily' ? 'daily' : DIFFICULTY_LABEL[props.lastGame.difficulty]} ·{' '}
          {formatTime(props.lastGame.elapsedMs)}
        </button>
      )}

      <section className="panel">
        <h2>New puzzle</h2>
        <div className="diff-grid">
          {(['easy', 'medium', 'hard', 'ultra'] as Difficulty[]).map((difficulty) => (
            <button key={difficulty} className="diff-btn" onClick={() => props.onFree(difficulty)}>
              <strong>{DIFFICULTY_LABEL[difficulty]}</strong>
              <span>{DIFF_COPY[difficulty]}</span>
            </button>
          ))}
        </div>
      </section>

      <button className="ghost-btn" onClick={props.onCalendar}>
        Open {props.monthName} & year tracker
      </button>
    </>
  )
}

function PlayView(props: {
  game: GameState | null
  loading: boolean
  onChange: (game: GameState | ((current: GameState | null) => GameState | null)) => void
  onHome: () => void
  onNew: () => void
  onCalendar: () => void
}) {
  const game = props.game
  if (props.loading || !game) {
    return <div className="loading">{props.loading ? 'Composing a unique puzzle…' : 'Choose a puzzle to begin.'}</div>
  }

  const title =
    game.kind === 'daily' && game.dateKey
      ? `Daily · ${game.dateKey}`
      : DIFFICULTY_LABEL[game.difficulty]

  return (
    <div className="play-screen">
      <div className="play-meta">
        <button className="ghost-btn" onClick={props.onHome}>
          Back
        </button>
        <div>
          <div className="kicker">{game.kind === 'daily' ? 'Daily challenge' : 'Puzzle'}</div>
          <strong>{title}</strong>
        </div>
        <div className="timer">{formatTime(game.elapsedMs)}</div>
        <button className="icon-btn" onClick={() => props.onChange(setPaused(game, !game.paused))} aria-label="Pause">
          {game.paused ? '▶' : '❚❚'}
        </button>
      </div>

      <div className="desktop-play">
        <Board
          game={game}
          onSelect={(index) => props.onChange(selectCell(game, index))}
          onResume={() => props.onChange(setPaused(game, false))}
        />
        <div className="side-panel">
          <div className="actions">
            <button className="action-btn" onClick={() => props.onChange(undo(game))} disabled={!game.history.length}>
              Undo
            </button>
            <button className="action-btn" onClick={() => props.onChange(redo(game))} disabled={!game.future.length}>
              Redo
            </button>
            <button className="action-btn" onClick={() => props.onChange(eraseCell(game))}>
              Erase
            </button>
            <button
              className={`action-btn ${game.notesMode ? 'active' : ''}`}
              onClick={() => props.onChange(toggleNotesMode(game))}
            >
              Notes
            </button>
            <button className="action-btn" onClick={() => props.onChange(giveHint(game))}>
              Hint
            </button>
          </div>
          <NumPad game={game} onDigit={(digit) => props.onChange(enterDigit(game, digit))} />
          <p className="muted desktop-only">
            Arrows or WASD move · 1–9 place · N notes · H hint · P pause · Ctrl/Cmd+Z undo
          </p>
        </div>
      </div>

      {game.completed && (
        <div className="modal-backdrop">
          <div className="victory">
            <div className="kicker">Solved</div>
            <h2>The grid is complete</h2>
            <p className="muted">
              {DIFFICULTY_LABEL[game.difficulty]} · {formatTime(game.elapsedMs)} · {game.hintsUsed} hints ·{' '}
              {game.mistakes} misses
            </p>
            <button className="primary-btn" onClick={props.onNew}>
              {game.kind === 'daily' ? 'Replay this daily' : 'New puzzle'}
            </button>
            <button className="ghost-btn" onClick={props.onCalendar}>
              Daily tracker
            </button>
            <button className="ghost-btn" onClick={props.onHome}>
              Home
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

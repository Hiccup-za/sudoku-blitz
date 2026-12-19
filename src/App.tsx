import { useEffect, useMemo, useRef, useState } from 'react'
import { generateDailyAsync, generatePuzzleAsync } from './engine/client'
import { generateMiniPuzzle, type MiniSize } from './engine/mini'
import { DIFFICULTY_LABEL, type Difficulty } from './engine/types'
import {
  isPlayableDate,
  loadDailyMap,
  localDateKey,
  upsertDailyRecord,
  type DailyMap,
} from './game/calendar'
import { clearGame, loadGame, loadLastGame, saveGame } from './game/persist'
import {
  loadGameplayPrefs,
  loadTileStyle,
  saveGameplayPrefs,
  saveTileStyle,
  type GameplayPrefs,
  type TileStyle,
} from './game/prefs'
import { fillProgress } from './game/progress'
import { playTone } from './game/sound'
import {
  createGame,
  dailyGameId,
  enterDigit,
  eraseCell,
  formatTime,
  freeGameId,
  giveHint,
  miniGameId,
  moveSelection,
  placeDigit,
  redo,
  resetBoard,
  selectCell,
  setPaused,
  tick,
  toggleNotesMode,
  undo,
  type GameState,
} from './game/state'
import { loadStats, recordSolve, statsKey, type StatsMap } from './game/stats'
import { browserStore } from './game/storage'
import { Board } from './ui/Board'
import { DailyCalendar } from './ui/DailyCalendar'
import { Dock, type DockId } from './ui/Dock'
import { CrownIcon, EraseIcon, NotesIcon, PauseIcon, UndoIcon } from './ui/icons'
import { NewGameSheet } from './ui/NewGameSheet'
import { NumPad } from './ui/NumPad'
import { StyleSheet } from './ui/StyleSheet'

type View = 'play' | 'daily'
type Sheet = 'play' | 'style' | null

export default function App() {
  const store = useMemo(() => browserStore(), [])
  const todayKey = localDateKey()
  const todayYear = Number(todayKey.slice(0, 4))
  const todayMonth = Number(todayKey.slice(5, 7))
  const booted = useRef(false)
  const wasCompleted = useRef(Boolean(loadLastGame(store)?.completed))

  const [view, setView] = useState<View>('play')
  const [sheet, setSheet] = useState<Sheet>(null)
  const [game, setGame] = useState<GameState | null>(() => loadLastGame(store))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dailyMap, setDailyMap] = useState<DailyMap>(() => loadDailyMap(store))
  const [calendarMonth, setCalendarMonth] = useState(todayMonth)
  const [calendarMode, setCalendarMode] = useState<'month' | 'year'>('month')
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const [tileStyle, setTileStyle] = useState<TileStyle>(() => loadTileStyle(store))
  const [prefs, setPrefs] = useState<GameplayPrefs>(() => loadGameplayPrefs(store))
  const [stats, setStats] = useState<StatsMap>(() => loadStats(store))
  const [hintGlow, setHintGlow] = useState(false)
  const [armedDigit, setArmedDigit] = useState<number | null>(null)
  const [newBest, setNewBest] = useState(false)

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
    if (!game) return
    if (game.completed && !wasCompleted.current) {
      const result = recordSolve(store, statsKey(game.kind, game.difficulty, game.size), game.elapsedMs)
      setStats(result.map)
      setNewBest(result.newBest)
      playTone(prefs.sound, 'complete')
    }
    if (!game.completed) setNewBest(false)
    wasCompleted.current = game.completed
  }, [game, prefs.sound, store])

  useEffect(() => {
    if (!game?.glowUnits.length) return
    playTone(prefs.sound, 'complete')
  }, [game?.glowUnits, prefs.sound])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (view !== 'play' || !game || sheet) return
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
        const digit = Number(key)
        setArmedDigit(digit)
        setGame((g) => (g ? enterDigit(g, digit, { autoClearNotes: prefs.autoClearNotes }) : g))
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
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, game, sheet, prefs.autoClearNotes])

  async function startFree(difficulty: Difficulty, fresh = false) {
    setError(null)
    setSheet(null)
    setArmedDigit(null)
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
          size: 9,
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

  function startMini(size: MiniSize, fresh = false) {
    setError(null)
    setSheet(null)
    setArmedDigit(null)
    const id = miniGameId(size)
    if (!fresh) {
      const existing = loadGame(store, id)
      if (existing && !existing.completed) {
        setGame(existing)
        setView('play')
        return
      }
    }
    const puzzle = generateMiniPuzzle(size)
    setGame(
      createGame({
        id,
        kind: 'mini',
        difficulty: 'easy',
        size,
        puzzle: puzzle.puzzle,
        solution: puzzle.solution,
      }),
    )
    setView('play')
  }

  async function startDaily(dateKey: string, redeal = false) {
    if (!isPlayableDate(dateKey, todayKey)) return
    setError(null)
    setSheet(null)
    setArmedDigit(null)
    const id = dailyGameId(dateKey)
    if (redeal) clearGame(store, id)
    const existing = loadGame(store, id)
    if (existing && !redeal) {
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
          size: 9,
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

  useEffect(() => {
    if (booted.current || game) return
    booted.current = true
    void startFree('easy')
  }, [game, store])

  function applyGame(next: GameState) {
    setGame(next)
  }

  function handleDigit(digit: number) {
    if (!game) return
    setArmedDigit(digit)
    const selected = game.selected
    if (selected != null && !game.givens[selected]) {
      const next = enterDigit(game, digit, { autoClearNotes: prefs.autoClearNotes })
      applyGame(next)
      if (next !== game) playTone(prefs.sound, 'place')
    }
  }

  function handleSelect(index: number) {
    if (!game) return
    if (armedDigit && !game.givens[index]) {
      const next = placeDigit(game, index, armedDigit, { autoClearNotes: prefs.autoClearNotes })
      applyGame(next)
      if (next !== game) playTone(prefs.sound, 'place')
      return
    }
    applyGame(selectCell(game, index))
  }

  const dockActive: DockId | null =
    view === 'daily' ? 'daily' : sheet === 'play' ? 'play' : sheet === 'style' ? 'style' : view === 'play' ? 'play' : null

  return (
    <div className="app-shell">
      <div className={`phone-frame ${view === 'play' ? 'view-play' : 'view-daily'}`}>
        {error && <div className="error-banner">{error}</div>}

        {view === 'daily' && (
          <DailyCalendar
            year={todayYear}
            month={calendarMonth}
            todayKey={todayKey}
            selectedKey={selectedDay}
            mode={calendarMode}
            map={dailyMap}
            onMode={setCalendarMode}
            onMonth={(month) => {
              setCalendarMonth(month)
              const day = Math.min(Number(selectedDay.slice(8)), new Date(todayYear, month, 0).getDate())
              const next = `${todayYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              setSelectedDay(next > todayKey ? todayKey : next)
            }}
            onSelect={setSelectedDay}
            onPlay={(dateKey, redeal) => {
              void startDaily(dateKey, redeal)
            }}
          />
        )}

        {view === 'play' && (
          <PlayView
            game={game}
            loading={loading}
            style={tileStyle}
            prefs={prefs}
            armedDigit={armedDigit}
            newBest={newBest}
            onChange={applyGame}
            onSelect={handleSelect}
            onDigit={handleDigit}
            onNewGame={() => setSheet('play')}
            onDailyArchive={() => {
              setSheet(null)
              setView('daily')
            }}
            onRestart={() => {
              if (!game) return
              if (game.kind === 'daily' && game.dateKey) {
                clearGame(store, game.id)
                void startDaily(game.dateKey, true)
              } else if (game.kind === 'mini') {
                startMini(game.size as MiniSize, true)
              } else {
                void startFree(game.difficulty, true)
              }
            }}
          />
        )}

        <Dock
          notesOn={Boolean(game?.notesMode)}
          hintGlow={hintGlow}
          active={dockActive}
          onDaily={() => {
            setSheet(null)
            setView('daily')
          }}
          onNotes={() => {
            if (!game || view !== 'play') {
              setView('play')
              return
            }
            setSheet(null)
            setGame(toggleNotesMode(game))
          }}
          onPlay={() => {
            setView('play')
            setSheet((current) => (current === 'play' ? null : 'play'))
          }}
          onHint={() => {
            if (!game || view !== 'play' || game.completed) return
            setSheet(null)
            setHintGlow(true)
            window.setTimeout(() => setHintGlow(false), 900)
            const next = giveHint(game)
            applyGame(next)
            playTone(prefs.sound, 'hint')
          }}
          onStyle={() => {
            setView('play')
            setSheet((current) => (current === 'style' ? null : 'style'))
          }}
        />

        {sheet === 'play' && (
          <NewGameSheet
            game={game}
            todayKey={todayKey}
            dailyMap={dailyMap}
            stats={stats}
            onClose={() => setSheet(null)}
            onResume={() => {
              setSheet(null)
              setView('play')
            }}
            onDaily={() => void startDaily(todayKey)}
            onFree={(difficulty) => void startFree(difficulty, true)}
            onMini={(size) => startMini(size, true)}
          />
        )}

        {sheet === 'style' && (
          <StyleSheet
            style={tileStyle}
            prefs={prefs}
            onClose={() => setSheet(null)}
            onStyle={(style) => {
              setTileStyle(style)
              saveTileStyle(store, style)
            }}
            onPrefs={(next) => {
              setPrefs(next)
              saveGameplayPrefs(store, next)
            }}
          />
        )}
      </div>
    </div>
  )
}

function PlayView(props: {
  game: GameState | null
  loading: boolean
  style: TileStyle
  prefs: GameplayPrefs
  armedDigit: number | null
  newBest: boolean
  onChange: (game: GameState) => void
  onSelect: (index: number) => void
  onDigit: (digit: number) => void
  onNewGame: () => void
  onDailyArchive: () => void
  onRestart: () => void
}) {
  const game = props.game
  if (props.loading || !game) {
    return <div className="loading">{props.loading ? 'Composing a unique puzzle…' : 'Choose a puzzle to begin.'}</div>
  }

  const title =
    game.kind === 'daily' && game.dateKey
      ? 'Daily'
      : game.kind === 'mini'
        ? `${game.size}×${game.size}`
        : DIFFICULTY_LABEL[game.difficulty]
  const progress = fillProgress(game)

  return (
    <div className="play-screen">
      <div className="play-hud">
        <div className="play-meta">
          <span className={`mode-pill ${game.kind === 'daily' ? 'daily' : game.difficulty}`}>{title}</span>
          <div className="timer">{props.prefs.showTimer ? formatTime(game.elapsedMs) : '··:··'}</div>
          <button
            className="pause-btn"
            onClick={() => props.onChange(setPaused(game, !game.paused))}
            aria-label={game.paused ? 'Resume' : 'Pause'}
          >
            <PauseIcon />
          </button>
        </div>
        <div className="progress-hairline" aria-hidden="true">
          <span style={{ width: `${progress.pct}%` }} />
        </div>
      </div>

      <Board
        game={game}
        style={props.style}
        highlightMatches={props.prefs.highlightMatches}
        armedDigit={props.armedDigit}
        onSelect={props.onSelect}
      />

      <div className="tool-row">
        <button className="tool-btn" onClick={() => props.onChange(undo(game))} disabled={!game.history.length}>
          <UndoIcon />
          Undo
        </button>
        <button className="tool-btn" onClick={() => props.onChange(eraseCell(game))}>
          <EraseIcon />
          Erase
        </button>
        <button
          className={`tool-btn ${game.notesMode ? 'active' : ''}`}
          onClick={() => props.onChange(toggleNotesMode(game))}
        >
          <NotesIcon />
          Notes
        </button>
      </div>

      <NumPad game={game} style={props.style} armedDigit={props.armedDigit} onDigit={props.onDigit} />

      {game.paused && (
        <div className="modal-backdrop pause-backdrop">
          <div className="pause-card">
            <span className={`mode-pill ${game.difficulty}`}>{title}</span>
            <h2>Paused</h2>
            <p className="muted">
              {formatTime(game.elapsedMs)} · {progress.pct}% filled
            </p>
            <button className="cta-btn" onClick={() => props.onChange(setPaused(game, false))}>
              Resume
            </button>
            <button className="ghost-btn" onClick={props.onRestart}>
              Restart Puzzle
            </button>
            <button className="ghost-btn" onClick={props.onNewGame}>
              New Game
            </button>
          </div>
        </div>
      )}

      {game.completed && (
        <div className="modal-backdrop">
          <div className="victory">
            <div className="victory-crown">
              <CrownIcon />
            </div>
            <div className="kicker">Solved</div>
            <h2>Puzzle complete</h2>
            {props.newBest && <span className="best-pill">New Best!</span>}
            <p className="muted">
              {title} · {formatTime(game.elapsedMs)}
              {game.hintsUsed ? ` · ${game.hintsUsed} hints` : ''}
            </p>
            <button className="cta-btn" onClick={() => props.onChange(resetBoard(game))}>
              Play Again
            </button>
            <button className="ghost-btn" onClick={props.onDailyArchive}>
              Daily Archive
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

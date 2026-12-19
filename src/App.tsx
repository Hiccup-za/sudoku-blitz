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
import { loadSound, loadTileStyle, saveSound, saveTileStyle, type TileStyle } from './game/prefs'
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
  redo,
  resetBoard,
  selectCell,
  setPaused,
  tick,
  toggleNotesMode,
  undo,
  type GameState,
} from './game/state'
import { browserStore } from './game/storage'
import { Board } from './ui/Board'
import { DailyCalendar } from './ui/DailyCalendar'
import { Dock, type DockId } from './ui/Dock'
import { NumPad } from './ui/NumPad'

type View = 'play' | 'daily'
type Sheet = 'play' | 'style' | null

const DIFF_COPY: Record<Difficulty, string> = {
  easy: 'Warm-up logic',
  medium: 'Pairs & locked cells',
  hard: 'Deeper patterns',
  ultra: 'Expert solving',
}

export default function App() {
  const store = useMemo(() => browserStore(), [])
  const todayKey = localDateKey()
  const todayYear = Number(todayKey.slice(0, 4))
  const todayMonth = Number(todayKey.slice(5, 7))
  const booted = useRef(false)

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
  const [soundOn, setSoundOn] = useState(() => loadSound(store))
  const [hintGlow, setHintGlow] = useState(false)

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
    if (!game?.glowUnits.length && !game?.completed) return
    playTone(soundOn, 'complete')
  }, [game?.glowUnits, game?.completed, soundOn])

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
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, game, sheet])

  async function startFree(difficulty: Difficulty, fresh = false) {
    setError(null)
    setSheet(null)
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

  const dockActive: DockId | null = view === 'daily' ? 'daily' : sheet === 'play' ? 'play' : sheet === 'style' ? 'style' : null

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
            onChange={applyGame}
            onDigit={(digit) => {
              if (!game) return
              const next = enterDigit(game, digit)
              applyGame(next)
              if (next !== game) playTone(soundOn, 'place')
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
            playTone(soundOn, 'hint')
          }}
          onStyle={() => {
            setView('play')
            setSheet((current) => (current === 'style' ? null : 'style'))
          }}
        />

        {sheet === 'play' && (
          <div className="sheet-backdrop" onClick={() => setSheet(null)}>
            <div className="sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="New game">
              <div className="sheet-handle" />
              <h2>New Game</h2>
              <p className="muted">Classic 9×9</p>
              <div className="diff-grid">
                {(['easy', 'medium', 'hard', 'ultra'] as Difficulty[]).map((difficulty) => (
                  <button key={difficulty} className="diff-btn" onClick={() => void startFree(difficulty, true)}>
                    <strong>{DIFFICULTY_LABEL[difficulty]}</strong>
                    <span>{DIFF_COPY[difficulty]}</span>
                  </button>
                ))}
              </div>
              <p className="muted">Shorter Puzzles</p>
              <div className="mini-row">
                <button className="diff-btn" onClick={() => startMini(4, true)}>
                  <strong>4×4</strong>
                  <span>Quick warm-up</span>
                </button>
                <button className="diff-btn" onClick={() => startMini(6, true)}>
                  <strong>6×6</strong>
                  <span>Short puzzle</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {sheet === 'style' && (
          <div className="sheet-backdrop" onClick={() => setSheet(null)}>
            <div className="sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Style">
              <div className="sheet-handle" />
              <h2>Style</h2>
              <div className="style-toggle">
                <button
                  className={tileStyle === 'color' ? 'active' : ''}
                  onClick={() => {
                    setTileStyle('color')
                    saveTileStyle(store, 'color')
                  }}
                >
                  Colour Tiles
                </button>
                <button
                  className={tileStyle === 'classic' ? 'active' : ''}
                  onClick={() => {
                    setTileStyle('classic')
                    saveTileStyle(store, 'classic')
                  }}
                >
                  Classic Tiles
                </button>
              </div>
              <div className="style-actions">
                <button
                  className="ghost-btn"
                  disabled={!game?.history.length}
                  onClick={() => {
                    if (game) setGame(undo(game))
                  }}
                >
                  Undo
                </button>
                <button
                  className="ghost-btn"
                  disabled={!game}
                  onClick={() => {
                    if (game) setGame(resetBoard(game))
                    setSheet(null)
                  }}
                >
                  Reset board
                </button>
                <button
                  className="ghost-btn"
                  onClick={() => {
                    const next = !soundOn
                    setSoundOn(next)
                    saveSound(store, next)
                  }}
                >
                  Sound {soundOn ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function PlayView(props: {
  game: GameState | null
  loading: boolean
  style: TileStyle
  onChange: (game: GameState) => void
  onDigit: (digit: number) => void
}) {
  const game = props.game
  if (props.loading || !game) {
    return <div className="loading">{props.loading ? 'Composing a unique puzzle…' : 'Choose a puzzle to begin.'}</div>
  }

  const title =
    game.kind === 'daily' && game.dateKey
      ? `Daily · ${game.dateKey}`
      : game.kind === 'mini'
        ? `${game.size}×${game.size}`
        : DIFFICULTY_LABEL[game.difficulty]

  return (
    <div className="play-screen">
      <div className="play-meta">
        <div>
          <div className="kicker">{game.kind === 'daily' ? 'Daily challenge' : game.kind === 'mini' ? 'Shorter puzzle' : 'Puzzle'}</div>
          <strong>{title}</strong>
        </div>
        <div className="timer">{formatTime(game.elapsedMs)}</div>
        <button
          className="icon-btn"
          onClick={() => props.onChange(setPaused(game, !game.paused))}
          aria-label={game.paused ? 'Resume' : 'Pause'}
        >
          {game.paused ? '▶' : '❚❚'}
        </button>
      </div>

      <Board
        game={game}
        style={props.style}
        onSelect={(index) => props.onChange(selectCell(game, index))}
        onResume={() => props.onChange(setPaused(game, false))}
      />

      <div className="tool-row">
        <button className="tool-btn" onClick={() => props.onChange(undo(game))} disabled={!game.history.length}>
          Undo
        </button>
        <button className="tool-btn" onClick={() => props.onChange(eraseCell(game))}>
          Erase
        </button>
        <button
          className={`tool-btn ${game.notesMode ? 'active' : ''}`}
          onClick={() => props.onChange(toggleNotesMode(game))}
        >
          Notes {game.notesMode ? 'On' : 'Off'}
        </button>
      </div>

      <NumPad game={game} style={props.style} onDigit={props.onDigit} />

      {game.completed && (
        <div className="modal-backdrop">
          <div className="victory">
            <div className="kicker">Solved</div>
            <h2>Puzzle complete</h2>
            <p className="muted">
              {title} · {formatTime(game.elapsedMs)}
              {game.hintsUsed ? ` · ${game.hintsUsed} hints` : ''}
            </p>
            <button className="cta-btn" onClick={() => props.onChange(resetBoard(game))}>
              {game.kind === 'daily' ? 'Replay this daily' : 'Play again'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  claimAnalyticsMount,
  endGameSession,
  releaseAnalyticsMount,
  startGameSession,
  updateGameSessionStats,
  type GameEndStats,
} from './analytics'
import { generatePuzzleAsync } from './engine/client'
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from './engine/types'
import { loadGame, saveGame } from './game/persist'
import {
  loadGameplayPrefs,
  loadTileStyle,
  saveGameplayPrefs,
  saveTileStyle,
  type GameplayPrefs,
  type TileStyle,
} from './game/prefs'
import { playTone } from './game/sound'
import {
  canErase,
  createGame,
  digitOutcome,
  enterDigit,
  eraseNotes,
  formatTime,
  freeGameId,
  giveHint,
  moveSelection,
  resetBoard,
  selectCell,
  setPaused,
  tick,
  toggleNotesMode,
  undo,
  type GameState,
} from './game/state'
import { loadStats, modeStats, recordSolve, statsKey } from './game/stats'
import { browserStore } from './game/storage'
import { Board } from './ui/Board'
import { ClassicMenu, type MenuEntry } from './ui/ClassicMenu'
import { useFlash, useKeydown, usePageHidden, useRejection, type Rejection } from './ui/hooks'
import { CrownIcon, EraseIcon, HintIcon, NotesIcon, UndoIcon } from './ui/icons'
import { NumPad } from './ui/NumPad'
import { ClassicHeader, type Notice } from './ui/PlayHeader'
import { StyleSheet } from './ui/StyleSheet'

type Sheet = 'menu' | 'themes' | null

function freshClassic(game: GameState): GameState {
  return { ...game, selected: null, hintIndex: null, paused: false }
}

/** Seconds of play between saves while only the clock has moved. */
const CLOCK_SAVE_MS = 5000

export function ClassicMode(props: { sound: boolean; onSound: (on: boolean) => void; onHome: () => void }) {
  const store = useMemo(() => browserStore(), [])
  const wasCompleted = useRef(false)
  const sessionLive = useRef(false)
  const sessionCells = useRef(0)
  const sessionMistakesBase = useRef(0)
  const prevValues = useRef<number[] | null>(null)
  const liveGame = useRef<GameState | null>(null)
  const [sheet, setSheet] = useState<Sheet>('menu')
  const [game, setGame] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(false)
  const [tileStyle, setTileStyle] = useState<TileStyle>(() => loadTileStyle(store))
  const [prefs, setPrefs] = useState<GameplayPrefs>(() => loadGameplayPrefs(store))
  const [rejection, reject] = useRejection()
  const [notice, flashNotice, clearNotice] = useFlash<Notice>(1600)
  const [newBest, setNewBest] = useState(false)

  function updatePrefs(next: GameplayPrefs) {
    setPrefs(next)
    saveGameplayPrefs(store, next)
  }

  function menuEntries(): Record<Difficulty, MenuEntry> {
    const stats = loadStats(store)
    const entry = (difficulty: Difficulty): MenuEntry => {
      const saved = loadGame(store, freeGameId(difficulty, prefs.timed))
      const inProgress = saved && !saved.completed && saved.values.some((value, i) => value && !saved.givens[i])
      if (inProgress) {
        return {
          label: 'Resume',
          detail: prefs.timed ? formatTime(saved.elapsedMs) : `${saved.values.filter((value) => !value).length} to go`,
        }
      }
      const best = modeStats(stats, difficulty).bestMs
      return prefs.timed && best != null ? { label: 'Best', detail: formatTime(best) } : null
    }
    return Object.fromEntries(DIFFICULTIES.map((difficulty) => [difficulty, entry(difficulty)])) as Record<
      Difficulty,
      MenuEntry
    >
  }

  const clockRunning = Boolean(game && game.timed && !game.paused && !game.completed && !loading && sheet == null)
  useEffect(() => {
    if (!clockRunning) return
    // Real elapsed time, on an interval that taps do not restart.
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const delta = now - last
      last = now
      setGame((current) => (current ? tick(current, delta) : current))
    }, 250)
    return () => window.clearInterval(id)
  }, [clockRunning])

  usePageHidden(() => {
    setGame((current) => (current?.timed ? setPaused(current, true) : current))
  })

  useEffect(() => {
    liveGame.current = game
  }, [game])

  const save = useCallback(() => {
    if (liveGame.current) saveGame(store, liveGame.current)
  }, [store])
  const clockSaves = game ? Math.floor(game.elapsedMs / CLOCK_SAVE_MS) : 0
  useEffect(save, [
    save,
    clockSaves,
    game?.id,
    game?.values,
    game?.notes,
    game?.mistakes,
    game?.hintsUsed,
    game?.paused,
    game?.completed,
  ])
  useEffect(() => {
    window.addEventListener('pagehide', save)
    return () => {
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [save])

  useEffect(() => {
    if (!game) return
    if (game.completed && !wasCompleted.current) {
      const ranked = game.timed && game.hintsUsed === 0
      const result = recordSolve(store, statsKey(game.kind, game.difficulty, game.size), ranked ? game.elapsedMs : null)
      setNewBest(result.newBest)
      playTone(props.sound, 'complete')
    }
    wasCompleted.current = game.completed
  }, [game, props.sound, store])

  function classicSessionStats(current: GameState): GameEndStats {
    return {
      cells_filled: sessionCells.current,
      mistakes: Math.max(0, current.mistakes - sessionMistakesBase.current),
      difficulty: current.difficulty,
    }
  }

  function syncClassicSession(current: GameState) {
    updateGameSessionStats(classicSessionStats(current))
  }

  function endClassicSession(reason: 'completed' | 'abandoned') {
    const current = liveGame.current
    if (!sessionLive.current) return
    endGameSession(reason, current ? classicSessionStats(current) : undefined)
    sessionLive.current = false
  }

  useEffect(() => {
    const epoch = claimAnalyticsMount()
    return () => releaseAnalyticsMount(epoch)
  }, [])

  useEffect(() => {
    if (!game || loading || sheet === 'menu') return
    if (game.completed && !sessionLive.current) return
    if (!sessionLive.current) {
      sessionLive.current = true
      sessionCells.current = 0
      sessionMistakesBase.current = game.mistakes
      prevValues.current = game.values.slice()
      startGameSession({ mode: 'classic', difficulty: game.difficulty }, { resumeIfActive: true })
    } else if (prevValues.current) {
      for (let index = 0; index < game.values.length; index++) {
        if (game.givens[index]) continue
        const wasCorrect = prevValues.current[index] === game.solution[index]
        const nowCorrect = game.values[index] === game.solution[index]
        if (!wasCorrect && nowCorrect) sessionCells.current += 1
      }
      prevValues.current = game.values.slice()
    }
    syncClassicSession(game)
    if (game.completed) endClassicSession('completed')
  }, [game, loading, sheet])

  async function start(difficulty: Difficulty, timed: boolean, fresh = false) {
    setSheet(null)
    const id = freeGameId(difficulty, timed)
    if (!fresh) {
      const existing = loadGame(store, id)
      if (existing && !existing.completed) {
        wasCompleted.current = false
        setGame(freshClassic(existing))
        return
      }
    }
    setLoading(true)
    try {
      const puzzle = await generatePuzzleAsync(difficulty)
      wasCompleted.current = false
      setGame(createGame({ id, kind: 'free', difficulty, size: 9, timed, puzzle: puzzle.puzzle, solution: puzzle.solution }))
    } catch {
      setSheet('menu')
    } finally {
      setLoading(false)
    }
  }

  function openMenu() {
    endClassicSession('abandoned')
    save()
    setSheet('menu')
  }

  function goHome() {
    endClassicSession('abandoned')
    props.onHome()
  }

  function handleDigit(digit: number) {
    if (!game || game.paused || game.completed) return
    const outcome = digitOutcome(game, digit)
    if (outcome === 'ignored') {
      flashNotice({ text: game.selected == null ? 'Tap an empty block first' : 'That block is already filled', bad: false })
      return
    }
    setGame((current) => (current ? enterDigit(current, digit, { autoClearNotes: prefs.autoClearNotes }) : current))
    if (outcome === 'rejected' && game.selected != null) {
      reject(game.selected, digit)
      flashNotice({ text: `${digit} doesn't go there`, bad: true })
      playTone(props.sound, 'wrong')
    } else {
      clearNotice()
      playTone(props.sound, 'place')
    }
  }

  const handleSelect = useCallback((index: number) => {
    setGame((current) => (current ? selectCell(current, index) : current))
  }, [])

  if (sheet === 'menu' && !loading) {
    return (
      <ClassicMenu
        timed={prefs.timed}
        entries={menuEntries()}
        onTimed={(timed) => updatePrefs({ ...prefs, timed })}
        onBack={props.onHome}
        onPick={(difficulty) => void start(difficulty, prefs.timed)}
      />
    )
  }

  if (loading || !game) return <div className="loading">Making your puzzle…</div>

  return (
    <>
      <ClassicPlay
        game={game}
        style={tileStyle}
        prefs={prefs}
        rejection={rejection}
        notice={notice}
        newBest={newBest}
        keysOff={sheet != null}
        onChange={setGame}
        onSelect={handleSelect}
        onDigit={handleDigit}
        onMenu={openMenu}
        onHome={goHome}
        onHint={() => {
          if (game.completed || game.paused) return
          setGame(giveHint(game))
          playTone(props.sound, 'hint')
        }}
        onOptions={() => setSheet('themes')}
        onRestart={() => {
          endClassicSession('abandoned')
          setGame(resetBoard(game))
        }}
        onNewPuzzle={() => {
          endClassicSession('abandoned')
          void start(game.difficulty, game.timed, true)
        }}
      />
      {sheet === 'themes' && (
        <StyleSheet
          style={tileStyle}
          prefs={prefs}
          sound={props.sound}
          onSound={props.onSound}
          onClose={() => setSheet(null)}
          onStyle={(style) => {
            setTileStyle(style)
            saveTileStyle(store, style)
          }}
          onPrefs={updatePrefs}
        />
      )}
    </>
  )
}

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

function ClassicPlay(props: {
  game: GameState
  style: TileStyle
  prefs: GameplayPrefs
  rejection: Rejection | null
  notice: Notice | null
  newBest: boolean
  keysOff: boolean
  onChange: (game: GameState) => void
  onSelect: (index: number) => void
  onDigit: (digit: number) => void
  onMenu: () => void
  onHome: () => void
  onHint: () => void
  onOptions: () => void
  onRestart: () => void
  onNewPuzzle: () => void
}) {
  const { game, onChange } = props
  const togglePause = () => onChange(setPaused(game, !game.paused))

  useKeydown((event) => {
    if (props.keysOff || game.completed) return
    const key = event.key.toLowerCase()
    if (key === 'escape' || key === 'p') return togglePause()
    if (game.paused) return
    if (ARROWS[event.key]) {
      event.preventDefault()
      onChange(moveSelection(game, ...ARROWS[event.key]))
    } else if (/^[1-9]$/.test(key)) props.onDigit(Number(key))
    else if (key === 'n') onChange(toggleNotesMode(game))
    else if (key === 'u') onChange(undo(game))
    else if (key === 'backspace' || key === 'delete') onChange(eraseNotes(game))
  })

  return (
    <div className={`play-screen classic-play ${props.style}`}>
      <ClassicHeader
        title={DIFFICULTY_LABEL[game.difficulty]}
        game={game}
        notice={props.notice}
        onBack={props.onMenu}
        onOptions={props.onOptions}
        onPause={togglePause}
      />
      <Board
        game={game}
        style={props.style}
        highlightMatches={props.prefs.highlightMatches}
        rejection={props.rejection}
        onSelect={props.onSelect}
      />
      <div className="play-controls">
        <div className="tool-row">
          <button onClick={() => onChange(undo(game))} disabled={game.history.length === 0}>
            <UndoIcon />
            Undo
          </button>
          <button onClick={() => onChange(eraseNotes(game))} disabled={!canErase(game)}>
            <EraseIcon />
            Clear notes
          </button>
          <button
            className={game.notesMode ? 'on' : ''}
            onClick={() => onChange(toggleNotesMode(game))}
            aria-pressed={game.notesMode}
          >
            <NotesIcon />
            Notes {game.notesMode ? 'on' : 'off'}
          </button>
          <button onClick={props.onHint}>
            <HintIcon />
            Hint
          </button>
        </div>
        <NumPad size={game.size} values={game.values} style={props.style} rejection={props.rejection} onDigit={props.onDigit} />
      </div>
      {game.paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>Paused</h2>
            <button className="cta-btn" onClick={togglePause}>Resume</button>
            <button className="ghost-btn" onClick={props.onRestart}>Restart this puzzle</button>
            <button className="ghost-btn" onClick={props.onNewPuzzle}>New puzzle</button>
            <button className="ghost-btn" onClick={props.onHome}>Home</button>
          </div>
        </div>
      )}
      {game.completed && (
        <div className="modal-backdrop">
          <div className="victory">
            <div className="victory-crown"><CrownIcon /></div>
            <h2>Puzzle complete</h2>
            {game.timed && <strong className="victory-time">{formatTime(game.elapsedMs)}</strong>}
            {props.newBest && game.timed && <span className="best-pill">New best time</span>}
            <p className="muted">
              {game.mistakes === 0 ? 'No mistakes' : `${game.mistakes} ${game.mistakes === 1 ? 'mistake' : 'mistakes'}`}
              {game.hintsUsed > 0 && `, ${game.hintsUsed} ${game.hintsUsed === 1 ? 'hint' : 'hints'}`}
            </p>
            {game.timed && game.hintsUsed > 0 && <p className="muted">Hinted puzzles don't set best times.</p>}
            <button className="cta-btn" onClick={props.onNewPuzzle}>New puzzle</button>
            <button className="ghost-btn" onClick={props.onMenu}>Change difficulty</button>
            <button className="ghost-btn" onClick={props.onHome}>Home</button>
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  claimAnalyticsMount,
  endGameSession,
  releaseAnalyticsMount,
  startGameSession,
  updateGameSessionStats,
  type GameEndStats,
} from './analytics'
import { generatePuzzleAsync } from './engine/client'
import { generateMiniPuzzle, type MiniSize } from './engine/mini'
import { DIFFICULTY_LABEL, type Difficulty } from './engine/types'
import { loadGame, saveGame } from './game/persist'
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
  enterDigit,
  eraseCell,
  formatTime,
  freeGameId,
  giveHint,
  miniGameId,
  placeDigit,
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
import { ClassicMarquee } from './ui/BalatroMarquee'
import { ClassicMenu } from './ui/ClassicMenu'
import { CrownIcon } from './ui/icons'
import { NumPad } from './ui/NumPad'
import { StyleSheet } from './ui/StyleSheet'

type Sheet = 'menu' | 'themes' | null

function freshClassic(game: GameState): GameState {
  return { ...game, selected: null, hintIndex: null }
}

export function ClassicMode(props: { onHome: () => void }) {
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
  const [hintGlow, setHintGlow] = useState(false)
  const [armedDigit, setArmedDigit] = useState<number | null>(null)
  const [newBest, setNewBest] = useState(false)
  const [menuTimes, setMenuTimes] = useState<Partial<Record<Difficulty, number | null>>>({})

  function refreshMenuTimes() {
    const next: Partial<Record<Difficulty, number | null>> = {}
    for (const difficulty of ['easy', 'medium', 'hard', 'ultra'] as Difficulty[]) {
      const saved = loadGame(store, freeGameId(difficulty))
      if (saved && !saved.completed) next[difficulty] = saved.elapsedMs
      else next[difficulty] = modeStats(loadStats(store), difficulty).bestMs
    }
    setMenuTimes(next)
  }

  useEffect(() => {
    refreshMenuTimes()
  }, [store])

  useEffect(() => {
    if (!game || sheet === 'menu' || game.paused || game.completed) return
    const id = window.setInterval(() => setGame((current) => (current ? tick(current, 1000) : current)), 1000)
    return () => window.clearInterval(id)
  }, [game, sheet])

  useEffect(() => {
    if (!game) return
    saveGame(store, game)
  }, [game, store])

  useEffect(() => {
    if (!game) return
    if (game.completed && !wasCompleted.current) {
      const result = recordSolve(store, statsKey(game.kind, game.difficulty, game.size), game.elapsedMs)
      setNewBest(result.newBest)
      playTone(prefs.sound, 'complete')
    }
    if (!game.completed) setNewBest(false)
    wasCompleted.current = game.completed
  }, [game, prefs.sound, store])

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
    liveGame.current = game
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

  async function startFree(difficulty: Difficulty, fresh = false) {
    setSheet(null)
    setArmedDigit(null)
    const id = freeGameId(difficulty)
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
      setGame(createGame({ id, kind: 'free', difficulty, size: 9, puzzle: puzzle.puzzle, solution: puzzle.solution }))
    } finally {
      setLoading(false)
    }
  }

  function startMini(size: MiniSize, fresh = false) {
    setSheet(null)
    const id = miniGameId(size)
    if (!fresh) {
      const existing = loadGame(store, id)
      if (existing && !existing.completed) {
        setGame(freshClassic(existing))
        return
      }
    }
    const puzzle = generateMiniPuzzle(size)
    setGame(createGame({ id, kind: 'mini', difficulty: 'easy', size, puzzle: puzzle.puzzle, solution: puzzle.solution }))
  }

  function openMenu() {
    endClassicSession('abandoned')
    setArmedDigit(null)
    refreshMenuTimes()
    setSheet('menu')
  }

  function handleDigit(digit: number) {
    if (!game) return
    setArmedDigit(digit)
    if (game.selected != null && !game.givens[game.selected]) {
      const next = enterDigit(game, digit, { autoClearNotes: prefs.autoClearNotes })
      setGame(next)
      if (next !== game) playTone(prefs.sound, 'place')
    }
  }

  function handleSelect(index: number) {
    if (!game) return
    if (armedDigit && !game.givens[index]) {
      const next = placeDigit(game, index, armedDigit, { autoClearNotes: prefs.autoClearNotes })
      setGame(next)
      if (next !== game) playTone(prefs.sound, 'place')
      return
    }
    setGame(selectCell(game, index))
  }

  if (sheet === 'menu' && !loading) {
    return (
      <ClassicMenu
        times={menuTimes}
        onBack={props.onHome}
        onPick={(difficulty) => void startFree(difficulty)}
      />
    )
  }

  return (
    <>
      <ClassicPlay
        game={game}
        loading={loading}
        style={tileStyle}
        prefs={prefs}
        armedDigit={armedDigit}
        newBest={newBest}
        notesOn={Boolean(game?.notesMode)}
        hintGlow={hintGlow}
        onChange={setGame}
        onSelect={handleSelect}
        onDigit={handleDigit}
        onNewGame={openMenu}
        onHome={() => {
          endClassicSession('abandoned')
          props.onHome()
        }}
        onNotes={() => game && setGame(toggleNotesMode(game))}
        onHint={() => {
          if (!game || game.completed) return
          setHintGlow(true)
          window.setTimeout(() => setHintGlow(false), 900)
          setGame(giveHint(game))
          playTone(prefs.sound, 'hint')
        }}
        onThemes={() => setSheet((current) => (current === 'themes' ? null : 'themes'))}
        onRestart={() => {
          if (!game) return
          endClassicSession('abandoned')
          if (game.kind === 'mini') startMini(game.size as MiniSize, true)
          else void startFree(game.difficulty, true)
        }}
      />
      {sheet === 'themes' && (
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
    </>
  )
}

function ClassicPlay(props: {
  game: GameState | null
  loading: boolean
  style: TileStyle
  prefs: GameplayPrefs
  armedDigit: number | null
  newBest: boolean
  notesOn: boolean
  hintGlow: boolean
  onChange: (game: GameState) => void
  onSelect: (index: number) => void
  onDigit: (digit: number) => void
  onNewGame: () => void
  onHome: () => void
  onNotes: () => void
  onHint: () => void
  onThemes: () => void
  onRestart: () => void
}) {
  const game = props.game
  if (props.loading || !game) return <div className="loading">Composing a unique puzzle…</div>
  const title = game.kind === 'mini' ? `${game.size}X${game.size}` : DIFFICULTY_LABEL[game.difficulty].toUpperCase()
  const progress = fillProgress(game)
  const filled = game.values.filter((value) => value > 0).length
  return (
    <div className={`play-screen classic-play ${props.style}`}>
      <ClassicMarquee
        difficulty={title}
        timer={props.prefs.showTimer ? formatTime(game.elapsedMs) : 'CLASSIC'}
        filled={filled}
        total={game.size * game.size}
        notesOn={props.notesOn}
        hintGlow={props.hintGlow}
        canUndo={game.history.length > 0}
        onHome={props.onHome}
        onUndo={() => props.onChange(undo(game))}
        onErase={() => props.onChange(eraseCell(game))}
        onNotes={props.onNotes}
        onPause={() => props.onChange(setPaused(game, !game.paused))}
        onHint={props.onHint}
        onNewGame={props.onNewGame}
        onThemes={props.onThemes}
      />
      <Board game={game} style={props.style} highlightMatches={props.prefs.highlightMatches} armedDigit={props.armedDigit} onSelect={props.onSelect} />
      <NumPad size={game.size} values={game.values} style={props.style} armedDigit={props.armedDigit} onDigit={props.onDigit} />
      {game.paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>Paused</h2>
            <p className="muted">{formatTime(game.elapsedMs)} · {progress.pct}% filled</p>
            <button className="cta-btn" onClick={() => props.onChange(setPaused(game, false))}>Resume</button>
            <button className="ghost-btn" onClick={props.onRestart}>Restart Puzzle</button>
            <button className="ghost-btn" onClick={props.onHome}>Home</button>
          </div>
        </div>
      )}
      {game.completed && (
        <div className="modal-backdrop">
          <div className="victory">
            <div className="victory-crown"><CrownIcon /></div>
            <h2>Puzzle complete</h2>
            {props.newBest && <span className="best-pill">New Best!</span>}
            <button className="cta-btn" onClick={() => props.onChange(resetBoard(game))}>Play Again</button>
            <button className="ghost-btn" onClick={props.onHome}>Home</button>
          </div>
        </div>
      )}
    </div>
  )
}

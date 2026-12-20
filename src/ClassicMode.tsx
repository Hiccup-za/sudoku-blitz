import { useEffect, useMemo, useRef, useState } from 'react'
import { generatePuzzleAsync } from './engine/client'
import { generateMiniPuzzle, type MiniSize } from './engine/mini'
import { DIFFICULTY_LABEL, type Difficulty } from './engine/types'
import { loadGame, loadLastGame, saveGame } from './game/persist'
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
import { loadStats, recordSolve, statsKey, type StatsMap } from './game/stats'
import { browserStore } from './game/storage'
import { Board } from './ui/Board'
import { Dock, type DockId } from './ui/Dock'
import { CrownIcon, EraseIcon, PauseIcon, UndoIcon } from './ui/icons'
import { NewGameSheet } from './ui/NewGameSheet'
import { NumPad } from './ui/NumPad'
import { StyleSheet } from './ui/StyleSheet'

type Sheet = 'play' | 'themes' | null

export function ClassicMode(props: { onHome: () => void; onDaily: () => void }) {
  const store = useMemo(() => browserStore(), [])
  const booted = useRef(false)
  const wasCompleted = useRef(Boolean(loadLastGame(store)?.completed))
  const [sheet, setSheet] = useState<Sheet>('play')
  const [game, setGame] = useState<GameState | null>(() => loadLastGame(store))
  const [loading, setLoading] = useState(false)
  const [tileStyle, setTileStyle] = useState<TileStyle>(() => loadTileStyle(store))
  const [prefs, setPrefs] = useState<GameplayPrefs>(() => loadGameplayPrefs(store))
  const [stats, setStats] = useState<StatsMap>(() => loadStats(store))
  const [hintGlow, setHintGlow] = useState(false)
  const [armedDigit, setArmedDigit] = useState<number | null>(null)
  const [newBest, setNewBest] = useState(false)

  useEffect(() => {
    if (!game || game.paused || game.completed) return
    const id = window.setInterval(() => setGame((current) => (current ? tick(current, 1000) : current)), 1000)
    return () => window.clearInterval(id)
  }, [game])

  useEffect(() => {
    if (!game) return
    saveGame(store, game)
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

  async function startFree(difficulty: Difficulty, fresh = false) {
    setSheet(null)
    setArmedDigit(null)
    const id = freeGameId(difficulty)
    if (!fresh) {
      const existing = loadGame(store, id)
      if (existing && !existing.completed) {
        setGame(existing)
        return
      }
    }
    setLoading(true)
    try {
      const puzzle = await generatePuzzleAsync(difficulty)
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
        setGame(existing)
        return
      }
    }
    const puzzle = generateMiniPuzzle(size)
    setGame(createGame({ id, kind: 'mini', difficulty: 'easy', size, puzzle: puzzle.puzzle, solution: puzzle.solution }))
  }

  useEffect(() => {
    if (booted.current || game) return
    booted.current = true
    void startFree('easy')
  }, [game])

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

  const dockActive: DockId | null = sheet === 'play' ? 'play' : sheet === 'themes' ? 'themes' : 'play'

  return (
    <>
      <ClassicPlay
        game={game}
        loading={loading}
        style={tileStyle}
        prefs={prefs}
        armedDigit={armedDigit}
        newBest={newBest}
        onChange={setGame}
        onSelect={handleSelect}
        onDigit={handleDigit}
        onNewGame={() => setSheet('play')}
        onHome={props.onHome}
        onRestart={() => {
          if (!game) return
          if (game.kind === 'mini') startMini(game.size as MiniSize, true)
          else void startFree(game.difficulty, true)
        }}
      />
      <Dock
        notesOn={Boolean(game?.notesMode)}
        hintGlow={hintGlow}
        active={dockActive}
        onDaily={props.onDaily}
        onNotes={() => game && setGame(toggleNotesMode(game))}
        onPlay={() => setSheet((current) => (current === 'play' ? null : 'play'))}
        onHint={() => {
          if (!game || game.completed) return
          setHintGlow(true)
          window.setTimeout(() => setHintGlow(false), 900)
          setGame(giveHint(game))
          playTone(prefs.sound, 'hint')
        }}
        onThemes={() => setSheet((current) => (current === 'themes' ? null : 'themes'))}
      />
      {sheet === 'play' && (
        <NewGameSheet
          game={game}
          stats={stats}
          onClose={() => setSheet(null)}
          onResume={() => setSheet(null)}
          onFree={(difficulty) => void startFree(difficulty, true)}
          onMini={(size) => startMini(size, true)}
        />
      )}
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
  onChange: (game: GameState) => void
  onSelect: (index: number) => void
  onDigit: (digit: number) => void
  onNewGame: () => void
  onHome: () => void
  onRestart: () => void
}) {
  const game = props.game
  if (props.loading || !game) return <div className="loading">Composing a unique puzzle…</div>
  const title = game.kind === 'mini' ? `${game.size}×${game.size}` : DIFFICULTY_LABEL[game.difficulty]
  const progress = fillProgress(game)
  return (
    <div className={`play-screen ${props.style}`}>
      <div className="play-meta">
        <button className="mode-pill" onClick={props.onHome}>{title}</button>
        <div className="timer">{props.prefs.showTimer ? formatTime(game.elapsedMs) : ''}</div>
        <div className="hud-actions">
          <button className="hud-btn" onClick={() => props.onChange(undo(game))} disabled={!game.history.length} aria-label="Undo">
            <UndoIcon />
          </button>
          <button className="hud-btn" onClick={() => props.onChange(eraseCell(game))} aria-label="Erase">
            <EraseIcon />
          </button>
          <button className="hud-btn" onClick={() => props.onChange(setPaused(game, !game.paused))} aria-label="Pause">
            <PauseIcon />
          </button>
        </div>
      </div>
      <Board game={game} style={props.style} highlightMatches={props.prefs.highlightMatches} armedDigit={props.armedDigit} onSelect={props.onSelect} />
      <div className="pad-well">
        <div className="pad-rule" />
        <NumPad size={game.size} values={game.values} style={props.style} armedDigit={props.armedDigit} onDigit={props.onDigit} />
      </div>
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

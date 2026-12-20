import { useEffect, useMemo, useRef, useState } from 'react'
import {
  applyAdventureHit,
  applyAdventureMiss,
  battleLabel,
  createBattle,
  defeatCause,
  softenGentlePuzzle,
  stageDef,
  tickAdventureClock,
  worldById,
  type AdventureRun,
  type BattleState,
} from '../engine/adventure'
import { pickSpotlight, zoneWaveCells } from '../engine/blitz'
import { generatePuzzleAsync } from '../engine/client'
import { createGame, type GameState } from '../game/state'
import { playBlitzHit, playBlitzWrong, playBoardClear, playZoneClear } from '../game/blitzSound'
import { ArcadeFX, type ArcadeBurst } from './ArcadeFX'
import { BattleStage, type StageFx } from './BattleStage'
import { Board } from './Board'
import { PauseIcon } from './icons'
import { NumPad } from './NumPad'
import { TILE_COLORS } from './tiles'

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

function heatFor(worldId: AdventureRun['worldId']): number {
  if (worldId === 'dunes') return 1
  if (worldId === 'citadel') return 2
  if (worldId === 'core') return 3
  return 0
}

export function AdventureBattle(props: {
  run: AdventureRun
  sound: boolean
  onSound: (on: boolean) => void
  onWin: (battle: BattleState) => void
  onLose: (battle: BattleState, cause: 'hp' | 'time') => void
  onMap: (battle: BattleState) => void
  onHome: (battle: BattleState) => void
}) {
  const stage = stageDef(props.run.worldId, props.run.stage)
  const [loading, setLoading] = useState(true)
  const [game, setGame] = useState<GameState | null>(null)
  const [battle, setBattle] = useState<BattleState>(() => createBattle(props.run))
  const [paused, setPaused] = useState(false)
  const [spotlightAt, setSpotlightAt] = useState(() => Date.now())
  const [slamIndex, setSlamIndex] = useState<number | null>(null)
  const [wrongIndex, setWrongIndex] = useState<number | null>(null)
  const [shake, setShake] = useState(false)
  const [zoneWave, setZoneWave] = useState<number[] | null>(null)
  const [fx, setFx] = useState<StageFx>({ kind: 'idle' })
  const [bursts, setBursts] = useState<ArcadeBurst[]>([])
  const fxId = useRef(1)
  const boardRef = useRef<HTMLDivElement>(null)
  const playRef = useRef<HTMLDivElement>(null)
  const finished = useRef(false)
  const gameRef = useRef<GameState | null>(null)
  const battleRef = useRef(battle)
  const spotlightAtRef = useRef(spotlightAt)
  const heat = heatFor(props.run.worldId)

  const spotlight = useMemo(() => {
    if (!game) return null
    return pickSpotlight(game.values, game.solution, heat)
  }, [game, heat])

  useEffect(() => {
    let cancelled = false
    async function deal() {
      setLoading(true)
      const world = worldById(props.run.worldId)
      const generated = await generatePuzzleAsync(world.difficulty, (props.run.seed + props.run.stage * 0x9e3779b9) >>> 0)
      const puzzle = world.gentle ? softenGentlePuzzle(generated) : generated
      if (cancelled) return
      const next = createGame({
        id: `adventure:${props.run.worldId}:${props.run.stage}`,
        kind: 'free',
        difficulty: puzzle.difficulty,
        size: 9,
        puzzle: puzzle.puzzle,
        solution: puzzle.solution,
      })
      const target = pickSpotlight(next.values, next.solution, heat)
      const dealt = { ...next, selected: target?.index ?? next.selected }
      gameRef.current = dealt
      setGame(dealt)
      const landed = Date.now()
      spotlightAtRef.current = landed
      setSpotlightAt(landed)
      setLoading(false)
    }
    void deal()
    return () => {
      cancelled = true
    }
  }, [props.run.worldId, props.run.stage, props.run.seed, heat])

  useEffect(() => {
    if (props.run.clock !== 'timed' || paused || loading || finished.current) return
    const id = window.setInterval(() => {
      setBattle((current) => {
        const next = tickAdventureClock(current, 200)
        battleRef.current = next
        return next
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [paused, loading, props.run.clock])

  const onLose = props.onLose
  useEffect(() => {
    const cause = defeatCause(battle)
    if (!cause || finished.current || loading) return
    finished.current = true
    onLose(battle, cause)
  }, [battle, loading, onLose])

  useEffect(() => {
    if (!game || !import.meta.env.DEV) return
    ;(window as Window & {
      __adventure?: { solution: number[]; values: number[]; spotlight: number | null }
    }).__adventure = {
      solution: game.solution,
      values: game.values,
      spotlight: spotlight?.index ?? null,
    }
  }, [game, spotlight])

  function pulseFx(next: StageFx, ms = 520) {
    setFx(next)
    window.setTimeout(() => setFx({ kind: 'idle' }), ms)
  }

  function place(digit: number, index: number) {
    const currentGame = gameRef.current
    const currentBattle = battleRef.current
    if (!currentGame || paused || finished.current || currentGame.givens[index] || currentGame.values[index]) return
    if (digit !== currentGame.solution[index]) {
      const miss = applyAdventureMiss(currentBattle)
      battleRef.current = miss.battle
      setBattle(miss.battle)
      setWrongIndex(index)
      setShake(true)
      window.setTimeout(() => setShake(false), 280)
      window.setTimeout(() => setWrongIndex(null), 320)
      pulseFx({ kind: 'enemy-attack', damage: miss.damage, blocked: miss.blocked }, 640)
      playBlitzWrong(props.sound)
      return
    }
    const values = currentGame.values.slice()
    values[index] = digit
    const elapsed = Date.now() - spotlightAtRef.current
    const result = applyAdventureHit(currentBattle, elapsed, values, index)
    battleRef.current = result.battle
    setBattle(result.battle)
    const nextTarget = pickSpotlight(values, currentGame.solution, heat)
    const nextGame = { ...currentGame, values, selected: nextTarget?.index ?? index }
    gameRef.current = nextGame
    setGame(nextGame)
    const landed = Date.now()
    spotlightAtRef.current = landed
    setSpotlightAt(landed)
    setSlamIndex(index)
    window.setTimeout(() => setSlamIndex(null), 320)
    const cell = boardRef.current?.querySelectorAll('.cell')[index]
    const host = playRef.current?.getBoundingClientRect()
    const rect = cell?.getBoundingClientRect()
    if (cell && host && rect) {
      setBursts((current) => [
        ...current.slice(-4),
        {
          id: fxId.current++,
          x: rect.left - host.left + rect.width / 2,
          y: rect.top - host.top + rect.height / 2,
          color: TILE_COLORS[digit] || '#FFB800',
          fever: result.battle.multiplier >= 8,
        },
      ])
    }
    playBlitzHit(props.sound, result.battle.streak, result.battle.multiplier >= 8)
    if (result.zones) {
      playZoneClear(props.sound)
      setZoneWave(zoneWaveCells(values, index))
      window.setTimeout(() => setZoneWave(null), 560)
    }
    if (result.ko) {
      finished.current = true
      pulseFx({ kind: 'ko' }, 900)
      playBoardClear(props.sound)
      window.setTimeout(() => props.onWin(result.battle), 860)
      return
    }
    pulseFx({
      kind: 'hero-attack',
      damage: result.damage,
      crit: result.crit,
      overdrive: result.battle.multiplier >= 5,
      overkill: result.overkill || result.shieldBreak,
    })
  }

  function onDigit(digit: number) {
    const currentGame = gameRef.current
    if (!currentGame) return
    const index =
      currentGame.selected != null && !currentGame.givens[currentGame.selected] && !currentGame.values[currentGame.selected]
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

  if (loading || !game) return <div className="loading">FORGING THE ARENA…</div>

  return (
    <div ref={playRef} className={`adventure-play world-${props.run.worldId} ${battle.multiplier >= 8 ? 'fever' : ''}`}>
      <ArcadeFX bursts={bursts} callouts={[]} fever={battle.multiplier >= 8} />
      <div className="adventure-hud">
        <div className="blitz-score">
          <strong>{battle.score.toLocaleString()}</strong>
          <span className={`mult-pill ${battle.multiplier >= 8 ? 'heat-4' : battle.multiplier >= 5 ? 'heat-3' : battle.multiplier >= 3 ? 'heat-2' : 'heat-1'}`}>
            ×{battle.multiplier}
          </span>
        </div>
        <div className={`adventure-clock ${props.run.clock === 'timed' && battle.timeMs < 15000 ? 'low' : ''}`}>
          <strong>{battleLabel(props.run.stage, props.run.clock, battle.timeMs)}</strong>
          <b className="speed-window" key={spotlightAt}>
            <em />
          </b>
        </div>
        <div className="blitz-hud-actions">
          <button className="hud-btn" onClick={() => props.onSound(!props.sound)} aria-label={props.sound ? 'Sound on' : 'Sound off'}>
            <SoundIcon on={props.sound} />
          </button>
          <button className="hud-btn" onClick={() => setPaused((value) => !value)} aria-label={paused ? 'Resume' : 'Pause'}>
            <PauseIcon />
          </button>
        </div>
      </div>

      <div className="adventure-board" ref={boardRef}>
        <Board
          game={{ ...game, selected: game.selected ?? spotlight?.index ?? null }}
          style="color"
          highlightMatches={false}
          armedDigit={null}
          spotlight={spotlight?.index ?? null}
          slamIndex={slamIndex}
          fever={battle.multiplier >= 8}
          zoneWave={zoneWave}
          wrongIndex={wrongIndex}
          onSelect={onSelect}
        />
      </div>

      <NumPad size={9} values={game.values} style="color" armedDigit={null} shake={shake} onDigit={onDigit} />

      <BattleStage
        worldId={props.run.worldId}
        enemyName={stage.enemy.name}
        enemyShape={stage.enemy.shape}
        enemyRole={stage.role}
        playerHp={battle.playerHp}
        playerMax={battle.maxHp}
        enemyHp={battle.enemyHp}
        enemyMax={battle.enemyMax}
        fx={fx}
      />

      {paused && (
        <div className="modal-backdrop">
          <div className="pause-card">
            <h2>PAUSED</h2>
            <button className="cta-btn" onClick={() => setPaused(false)}>RESUME</button>
            <button className="ghost-btn" onClick={() => props.onMap(battleRef.current)}>MAP</button>
            <button className="ghost-btn" onClick={() => props.onHome(battleRef.current)}>HOME</button>
          </div>
        </div>
      )}
    </div>
  )
}

import { completedZones, multiplierForStreak, speedTier, type SpeedTier } from './blitz'
import { generatePuzzleSafe } from './generator'
import { clueCount } from './grid'
import type { Difficulty, Puzzle } from './types'
import { CELLS } from './types'

export type WorldId = 'meadow' | 'caverns' | 'dunes' | 'citadel' | 'core'
export type AdventureClock = 'timed' | 'untimed'
export type StageRole = 'standard' | 'elite' | 'miniboss' | 'boss'
export type EnemyShape =
  | 'triangle'
  | 'diamond'
  | 'hex'
  | 'prism'
  | 'crown'
  | 'dualring'
  | 'octa'
  | 'twincore'
  | 'spire'
  | 'titan'
export type ShopItemId = 'potion' | 'elixir' | 'aegis'
export type DefeatCause = 'hp' | 'time'

export interface WorldDef {
  id: WorldId
  index: number
  name: string
  theme: string
  difficultyLabel: string
  difficulty: Difficulty
  gentle: boolean
  colors: [string, string, string]
}

export interface EnemyDef {
  name: string
  shape: EnemyShape
  maxHp: number
  baseDamage: number
  counterDamage: number
  gold: number
  clearBonus: number
}

export interface StageDef {
  worldId: WorldId
  slot: number
  role: StageRole
  enemy: EnemyDef
  timeMs: number
  difficulty: Difficulty
  gentle: boolean
}

export interface AdventureRun {
  worldId: WorldId
  clock: AdventureClock
  stage: number
  hp: number
  maxHp: number
  gold: number
  shield: boolean
  stagesCleared: number
  goldEarned: number
  score: number
  maxStreak: number
  seed: number
  active: boolean
}

export interface BattleState {
  worldId: WorldId
  slot: number
  clock: AdventureClock
  playerHp: number
  maxHp: number
  shield: boolean
  enemyHp: number
  enemyMax: number
  overkill: boolean
  overkillHits: number
  streak: number
  maxStreak: number
  multiplier: number
  score: number
  timeMs: number
  cellsCleared: number
  zonesCleared: number
}

export interface AdventureHitResult {
  battle: BattleState
  damage: number
  crit: boolean
  overkill: boolean
  shieldBreak: boolean
  ko: boolean
  zones: number
  tier: SpeedTier
}

export interface AdventureMissResult {
  battle: BattleState
  damage: number
  blocked: boolean
  defeated: boolean
}

export interface ShopItem {
  id: ShopItemId
  name: string
  cost: number
  detail: string
}

export interface BuyResult {
  run: AdventureRun
  ok: boolean
  reason?: 'gold' | 'full' | 'shield'
}

export const PLAYER_MAX_HP = 100
export const ZONE_TIME_MS = 5000
export const OVERKILL_GOLD = 4
export const POTION_HEAL = 35

export const SHOP: Record<ShopItemId, ShopItem> = {
  potion: { id: 'potion', name: 'Potion', cost: 40, detail: '+35 HP' },
  elixir: { id: 'elixir', name: 'Full Elixir', cost: 85, detail: '100% HP' },
  aegis: { id: 'aegis', name: 'Aegis Shield', cost: 55, detail: 'Blocks 1 miss' },
}

export const WORLDS: WorldDef[] = [
  {
    id: 'meadow',
    index: 0,
    name: 'Neon Meadow',
    theme: 'Casual',
    difficultyLabel: 'Gentle',
    difficulty: 'easy',
    gentle: true,
    colors: ['#00D4AA', '#00C2FF', '#FF5C8A'],
  },
  {
    id: 'caverns',
    index: 1,
    name: 'Cobalt Caverns',
    theme: 'Easy',
    difficultyLabel: 'Easy',
    difficulty: 'easy',
    gentle: false,
    colors: ['#3B66FF', '#00C2FF', '#8B3DFF'],
  },
  {
    id: 'dunes',
    index: 2,
    name: 'Solar Dunes',
    theme: 'Medium',
    difficultyLabel: 'Medium',
    difficulty: 'medium',
    gentle: false,
    colors: ['#FF7A00', '#FFB800', '#FF2E93'],
  },
  {
    id: 'citadel',
    index: 3,
    name: 'Violet Citadel',
    theme: 'Hard',
    difficultyLabel: 'Hard',
    difficulty: 'hard',
    gentle: false,
    colors: ['#8B3DFF', '#FF2E93', '#00C2FF'],
  },
  {
    id: 'core',
    index: 4,
    name: 'Obsidian Core',
    theme: 'Ultra Hard',
    difficultyLabel: 'Ultra Hard',
    difficulty: 'ultra',
    gentle: false,
    colors: ['#F42C3D', '#FF7A00', '#FFB800'],
  },
]

const WORLD_TIME_MS = [120_000, 150_000, 175_000, 205_000, 230_000]
const WORLD_HP = [0.9, 1, 1.1, 1.25, 1.4]
const SLOT_HP = [0, 420, 520, 640, 760, 1400, 980, 1120, 1280, 1460, 2400]
const SLOT_DAMAGE = [0, 16, 17, 18, 19, 24, 20, 21, 22, 23, 28]
const SLOT_GOLD = [0, 18, 22, 26, 30, 70, 40, 46, 52, 58, 140]
const SLOT_CLEAR = [0, 8, 10, 12, 14, 30, 18, 20, 22, 24, 80]
const SLOT_SHAPE: EnemyShape[] = [
  'triangle',
  'triangle',
  'diamond',
  'hex',
  'prism',
  'crown',
  'dualring',
  'octa',
  'twincore',
  'spire',
  'titan',
]

const ENEMY_NAMES: Record<WorldId, string[]> = {
  meadow: [
    '',
    'Triangle Scout',
    'Diamond Drone',
    'Hex Sentinel',
    'Prism Guard',
    'Meadow Crown',
    'Twin Bloom',
    'Octa Ranger',
    'Dual-Ring Sprite',
    'Twin-Core Petal',
    'Prism Sovereign',
  ],
  caverns: [
    '',
    'Crystal Scout',
    'Cavern Drone',
    'Hex Stalactite',
    'Prism Miner',
    'Crystal Warden',
    'Twin Spire',
    'Armoured Geode',
    'Dual-Ring Echo',
    'Twin-Core Shard',
    'Cobalt Titan',
  ],
  dunes: [
    '',
    'Dune Scout',
    'Sun Drone',
    'Hex Obelisk',
    'Prism Raider',
    'Solar Warden',
    'Twin Obelisk',
    'Armoured Pyramid',
    'Dual-Ring Mirage',
    'Twin-Core Ember',
    'Solar Pharaoh',
  ],
  citadel: [
    '',
    'Citadel Scout',
    'Arcane Drone',
    'Hex Arch',
    'Prism Knight',
    'Violet Warden',
    'Twin Arch',
    'Armoured Spire',
    'Dual-Ring Bolt',
    'Twin-Core Sigil',
    'Citadel Titan',
  ],
  core: [
    '',
    'Ember Scout',
    'Core Drone',
    'Hex Monolith',
    'Prism Breaker',
    'Molten Warden',
    'Twin Fracture',
    'Armoured Monolith',
    'Dual-Ring Reactor',
    'Twin-Core Ember',
    'Obsidian Titan',
  ],
}

export function worldById(id: WorldId): WorldDef {
  const world = WORLDS.find((entry) => entry.id === id)
  if (!world) throw new Error(`Unknown world ${id}`)
  return world
}

export function stageRole(slot: number): StageRole {
  if (slot === 5) return 'miniboss'
  if (slot === 10) return 'boss'
  if (slot >= 6) return 'elite'
  return 'standard'
}

export function counterDamage(worldId: WorldId, role: StageRole): number {
  const world = worldById(worldId).index
  if (role === 'boss') return Math.min(30, 25 + world)
  if (role === 'miniboss') return Math.min(24, 20 + world)
  if (role === 'elite') return Math.min(18, 14 + world)
  return Math.min(18, 12 + world)
}

export function stageTimeMs(worldId: WorldId, slot: number): number {
  const role = stageRole(slot)
  const extra = role === 'miniboss' || role === 'boss' ? 10_000 : 0
  return WORLD_TIME_MS[worldById(worldId).index] + extra
}

export function stageDef(worldId: WorldId, slot: number): StageDef {
  if (slot < 1 || slot > 10) throw new Error(`Stage ${slot} is out of range`)
  const world = worldById(worldId)
  const role = stageRole(slot)
  return {
    worldId,
    slot,
    role,
    timeMs: stageTimeMs(worldId, slot),
    difficulty: world.difficulty,
    gentle: world.gentle,
    enemy: {
      name: ENEMY_NAMES[worldId][slot],
      shape: SLOT_SHAPE[slot],
      maxHp: Math.round(SLOT_HP[slot] * WORLD_HP[world.index]),
      baseDamage: SLOT_DAMAGE[slot],
      counterDamage: counterDamage(worldId, role),
      gold: SLOT_GOLD[slot] + world.index * 4,
      clearBonus: SLOT_CLEAR[slot] + world.index * 6,
    },
  }
}

export function allStages(): StageDef[] {
  return WORLDS.flatMap((world) => Array.from({ length: 10 }, (_, i) => stageDef(world.id, i + 1)))
}

export function speedDamageBonus(tier: SpeedTier): number {
  if (tier === 'blitz') return 1.6
  if (tier === 'fast') return 1.3
  if (tier === 'clean') return 1.1
  return 1
}

export function hitDamage(baseDamage: number, multiplier: number, tier: SpeedTier): number {
  return Math.max(1, Math.round(baseDamage * multiplier * speedDamageBonus(tier)))
}

export function createRun(worldId: WorldId, clock: AdventureClock, seed: number): AdventureRun {
  return {
    worldId,
    clock,
    stage: 1,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: 0,
    shield: false,
    stagesCleared: 0,
    goldEarned: 0,
    score: 0,
    maxStreak: 0,
    seed: seed >>> 0,
    active: true,
  }
}

export function createBattle(run: AdventureRun): BattleState {
  const stage = stageDef(run.worldId, run.stage)
  return {
    worldId: run.worldId,
    slot: run.stage,
    clock: run.clock,
    playerHp: run.hp,
    maxHp: run.maxHp,
    shield: run.shield,
    enemyHp: stage.enemy.maxHp,
    enemyMax: stage.enemy.maxHp,
    overkill: false,
    overkillHits: 0,
    streak: 0,
    maxStreak: 0,
    multiplier: 1,
    score: 0,
    timeMs: run.clock === 'timed' ? stage.timeMs : 0,
    cellsCleared: 0,
    zonesCleared: 0,
  }
}

export function adventureExpired(timeMs: number, clock: AdventureClock): boolean {
  return clock === 'timed' && timeMs <= 0
}

export function tickAdventureClock(battle: BattleState, deltaMs: number): BattleState {
  if (battle.clock !== 'timed') return battle
  return { ...battle, timeMs: Math.max(0, battle.timeMs - deltaMs) }
}

export function defeatCause(battle: BattleState): DefeatCause | null {
  if (battle.playerHp <= 0) return 'hp'
  if (adventureExpired(battle.timeMs, battle.clock)) return 'time'
  return null
}

function isBoardClear(values: ArrayLike<number>): boolean {
  for (let i = 0; i < CELLS; i++) if (!values[i]) return false
  return true
}

export function applyAdventureHit(
  battle: BattleState,
  elapsedMs: number,
  valuesAfter: ArrayLike<number>,
  index: number,
): AdventureHitResult {
  const stage = stageDef(battle.worldId, battle.slot)
  const streak = battle.streak + 1
  const multiplier = multiplierForStreak(streak)
  const tier = speedTier(elapsedMs)
  const zones = completedZones(valuesAfter, index)
  const boardClear = isBoardClear(valuesAfter)
  let damage = hitDamage(stage.enemy.baseDamage, multiplier, tier)
  const alreadyBroken = battle.enemyHp <= 0
  let enemyHp = Math.max(0, battle.enemyHp - damage)
  const shieldBreak = !alreadyBroken && enemyHp <= 0 && !boardClear
  const overkill = alreadyBroken || (enemyHp <= 0 && !boardClear)
  if (boardClear) {
    damage = Math.max(damage, battle.enemyHp)
    enemyHp = 0
  }
  const gained = (tier === 'blitz' ? 300 : tier === 'fast' ? 200 : tier === 'clean' ? 120 : 60) * multiplier
  const timeMs =
    battle.clock === 'timed' ? battle.timeMs + zones * ZONE_TIME_MS : battle.timeMs
  return {
    battle: {
      ...battle,
      enemyHp,
      overkill: overkill || battle.overkill || enemyHp <= 0,
      overkillHits: battle.overkillHits + (alreadyBroken ? 1 : 0),
      streak,
      maxStreak: Math.max(battle.maxStreak, streak),
      multiplier,
      score: battle.score + gained + zones * 1000 * multiplier,
      timeMs,
      cellsCleared: battle.cellsCleared + 1,
      zonesCleared: battle.zonesCleared + zones,
    },
    damage,
    crit: multiplier >= 5,
    overkill: alreadyBroken || shieldBreak,
    shieldBreak,
    ko: boardClear,
    zones,
    tier,
  }
}

export function applyAdventureMiss(battle: BattleState): AdventureMissResult {
  const stage = stageDef(battle.worldId, battle.slot)
  if (battle.shield) {
    return {
      battle: { ...battle, shield: false, streak: 0, multiplier: 1 },
      damage: 0,
      blocked: true,
      defeated: false,
    }
  }
  const playerHp = Math.max(0, battle.playerHp - stage.enemy.counterDamage)
  return {
    battle: { ...battle, playerHp, streak: 0, multiplier: 1 },
    damage: stage.enemy.counterDamage,
    blocked: false,
    defeated: playerHp <= 0,
  }
}

export function stagePayout(battle: BattleState): number {
  const stage = stageDef(battle.worldId, battle.slot)
  const streakBonus = Math.max(0, battle.maxStreak - 1) * 2
  return stage.enemy.gold + stage.enemy.clearBonus + battle.overkillHits * OVERKILL_GOLD + streakBonus
}

export function completeStage(run: AdventureRun, battle: BattleState): AdventureRun {
  const payout = stagePayout(battle)
  const nextStage = Math.min(11, run.stage + 1)
  return {
    ...run,
    hp: battle.playerHp,
    shield: battle.shield,
    gold: run.gold + payout,
    goldEarned: run.goldEarned + payout,
    stage: nextStage,
    stagesCleared: run.stagesCleared + 1,
    score: run.score + battle.score,
    maxStreak: Math.max(run.maxStreak, battle.maxStreak),
    active: nextStage <= 10,
  }
}

export function syncBattleToRun(run: AdventureRun, battle: BattleState): AdventureRun {
  return {
    ...run,
    hp: battle.playerHp,
    shield: battle.shield,
    score: run.score,
    maxStreak: Math.max(run.maxStreak, battle.maxStreak),
  }
}

export function buyShopItem(run: AdventureRun, itemId: ShopItemId): BuyResult {
  const item = SHOP[itemId]
  if (run.gold < item.cost) return { run, ok: false, reason: 'gold' }
  if (itemId === 'aegis') {
    if (run.shield) return { run, ok: false, reason: 'shield' }
    return { run: { ...run, gold: run.gold - item.cost, shield: true }, ok: true }
  }
  if (run.hp >= run.maxHp) return { run, ok: false, reason: 'full' }
  const hp = itemId === 'elixir' ? run.maxHp : Math.min(run.maxHp, run.hp + POTION_HEAL)
  return { run: { ...run, gold: run.gold - item.cost, hp }, ok: true }
}

export function adventureSeed(seed: number, worldId: WorldId, slot: number): number {
  return (seed + worldById(worldId).index * 0x85ebca6b + slot * 0x9e3779b9) >>> 0
}

export function softenGentlePuzzle(puzzle: Puzzle, minClues = 52): Puzzle {
  const next = puzzle.puzzle.slice()
  for (let i = 0; i < CELLS && clueCount(next) < minClues; i++) {
    if (!next[i]) next[i] = puzzle.solution[i]
  }
  return { ...puzzle, puzzle: next, clues: clueCount(next) }
}

export function generateAdventurePuzzle(worldId: WorldId, slot: number, seed: number): Puzzle {
  const stage = stageDef(worldId, slot)
  const puzzle = generatePuzzleSafe({ difficulty: stage.difficulty, seed: adventureSeed(seed, worldId, slot) })
  return stage.gentle ? softenGentlePuzzle(puzzle) : puzzle
}

export function battleLabel(slot: number, clock: AdventureClock, timeMs: number): string {
  if (clock === 'untimed') return `STAGE ${slot}`
  const total = Math.max(0, Math.ceil(timeMs / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `S${slot} · ${m}:${String(s).padStart(2, '0')}`
}

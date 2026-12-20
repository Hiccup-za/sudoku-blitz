import { describe, expect, it } from 'vitest'
import {
  WORLDS,
  adventureExpired,
  allStages,
  applyAdventureHit,
  applyAdventureMiss,
  buyShopItem,
  completeStage,
  counterDamage,
  createBattle,
  createRun,
  defeatCause,
  hitDamage,
  softenGentlePuzzle,
  stageDef,
  stageRole,
  tickAdventureClock,
} from './adventure'
import type { Puzzle } from './types'

function openBoard(): number[] {
  return Array.from({ length: 81 }, () => 0)
}

describe('adventure engine', () => {
  it('defines 5 worlds and 10 stages with mini-boss at 5 and boss at 10', () => {
    expect(WORLDS.map((world) => world.id)).toEqual(['meadow', 'caverns', 'dunes', 'citadel', 'core'])
    expect(WORLDS.map((world) => world.difficulty)).toEqual(['easy', 'easy', 'medium', 'hard', 'ultra'])
    expect(WORLDS[0].gentle).toBe(true)
    const stages = allStages()
    expect(stages).toHaveLength(50)
    for (const world of WORLDS) {
      for (let slot = 1; slot <= 10; slot++) {
        const stage = stageDef(world.id, slot)
        expect(stage.enemy.name.length).toBeGreaterThan(3)
        expect(stage.enemy.maxHp).toBeGreaterThan(0)
        expect(stage.timeMs).toBeGreaterThanOrEqual(120_000)
        expect(stage.timeMs).toBeLessThanOrEqual(240_000)
        expect(stageRole(slot)).toBe(stage.role)
      }
      expect(stageDef(world.id, 5).role).toBe('miniboss')
      expect(stageDef(world.id, 10).role).toBe('boss')
      expect(stageDef(world.id, 5).enemy.maxHp).toBeGreaterThan(stageDef(world.id, 4).enemy.maxHp)
      expect(stageDef(world.id, 10).enemy.maxHp).toBeGreaterThan(stageDef(world.id, 5).enemy.maxHp)
      expect(stageDef(world.id, 10).enemy.gold).toBeGreaterThan(stageDef(world.id, 9).enemy.gold)
      expect(counterDamage(world.id, 'standard')).toBeGreaterThanOrEqual(12)
      expect(counterDamage(world.id, 'standard')).toBeLessThanOrEqual(18)
      expect(counterDamage(world.id, 'miniboss')).toBeGreaterThanOrEqual(20)
      expect(counterDamage(world.id, 'miniboss')).toBeLessThanOrEqual(24)
      expect(counterDamage(world.id, 'boss')).toBeGreaterThanOrEqual(25)
      expect(counterDamage(world.id, 'boss')).toBeLessThanOrEqual(30)
    }
  })

  it('scales hit damage with streak multiplier and speed', () => {
    const base = stageDef('meadow', 1).enemy.baseDamage
    const slow = hitDamage(base, 1, 'normal')
    const blitz = hitDamage(base, 1, 'blitz')
    const streaked = hitDamage(base, 5, 'blitz')
    expect(blitz).toBeGreaterThan(slow)
    expect(streaked).toBeGreaterThan(blitz)

    let battle = createBattle(createRun('meadow', 'untimed', 7))
    const values = openBoard()
    values[0] = 1
    const first = applyAdventureHit(battle, 800, values, 0)
    values[1] = 2
    const second = applyAdventureHit(first.battle, 800, values, 1)
    expect(first.battle.multiplier).toBe(1)
    expect(second.battle.multiplier).toBe(2)
    expect(second.damage).toBeGreaterThan(first.damage)
    expect(second.battle.enemyHp).toBeLessThan(first.battle.enemyHp)
  })

  it('always KOs on board clear even if enemy HP remains', () => {
    const run = createRun('core', 'untimed', 3)
    let battle = createBattle(run)
    battle = { ...battle, enemyHp: battle.enemyMax }
    const filled = Array.from({ length: 81 }, () => 1)
    const result = applyAdventureHit(battle, 4200, filled, 80)
    expect(result.ko).toBe(true)
    expect(result.battle.enemyHp).toBe(0)
    expect(result.damage).toBeGreaterThanOrEqual(battle.enemyMax)
  })

  it('enters overkill after enemy HP is depleted before the board is clear', () => {
    let battle = createBattle(createRun('meadow', 'untimed', 1))
    battle = { ...battle, enemyHp: 1 }
    const values = openBoard()
    values[0] = 4
    const broken = applyAdventureHit(battle, 900, values, 0)
    expect(broken.shieldBreak).toBe(true)
    expect(broken.battle.enemyHp).toBe(0)
    expect(broken.ko).toBe(false)
    values[1] = 5
    const extra = applyAdventureHit(broken.battle, 900, values, 1)
    expect(extra.overkill).toBe(true)
    expect(extra.battle.overkillHits).toBe(1)
    expect(extra.ko).toBe(false)
  })

  it('loses HP and resets streak on a wrong tap, unless Aegis blocks it', () => {
    let battle = createBattle(createRun('dunes', 'untimed', 2))
    const values = openBoard()
    values[0] = 3
    battle = applyAdventureHit(battle, 700, values, 0).battle
    expect(battle.streak).toBe(1)
    const miss = applyAdventureMiss(battle)
    expect(miss.blocked).toBe(false)
    expect(miss.damage).toBe(counterDamage('dunes', 'standard'))
    expect(miss.battle.playerHp).toBe(100 - miss.damage)
    expect(miss.battle.streak).toBe(0)
    expect(miss.battle.multiplier).toBe(1)

    const shielded = applyAdventureMiss({ ...battle, shield: true, playerHp: 64 })
    expect(shielded.blocked).toBe(true)
    expect(shielded.damage).toBe(0)
    expect(shielded.battle.playerHp).toBe(64)
    expect(shielded.battle.shield).toBe(false)
    expect(shielded.battle.streak).toBe(0)
  })

  it('defeats the run at 0 HP', () => {
    let battle = createBattle(createRun('core', 'untimed', 9))
    battle = { ...battle, slot: 10, playerHp: 20 }
    const miss = applyAdventureMiss(battle)
    expect(miss.battle.playerHp).toBe(0)
    expect(miss.defeated).toBe(true)
    expect(defeatCause(miss.battle)).toBe('hp')
  })

  it('defeats timed runs when the clock expires and ignores the clock when untimed', () => {
    const timed = createBattle(createRun('meadow', 'timed', 4))
    expect(timed.timeMs).toBe(stageDef('meadow', 1).timeMs)
    const expired = tickAdventureClock(timed, timed.timeMs + 500)
    expect(expired.timeMs).toBe(0)
    expect(adventureExpired(expired.timeMs, 'timed')).toBe(true)
    expect(defeatCause(expired)).toBe('time')

    const untimed = createBattle(createRun('meadow', 'untimed', 4))
    expect(untimed.timeMs).toBe(0)
    const still = tickAdventureClock(untimed, 999_000)
    expect(still.timeMs).toBe(0)
    expect(adventureExpired(still.timeMs, 'untimed')).toBe(false)
    expect(defeatCause(still)).toBeNull()
  })

  it('adds five seconds on a timed zone clear', () => {
    const battle = createBattle(createRun('caverns', 'timed', 5))
    const rowClear = Array.from({ length: 81 }, (_, i) => (i < 9 ? 1 : 0))
    const result = applyAdventureHit(battle, 2000, rowClear, 8)
    expect(result.zones).toBe(1)
    expect(result.battle.timeMs).toBe(battle.timeMs + 5000)
  })

  it('buys shop items, deducts gold, and rejects impossible purchases', () => {
    let run = createRun('meadow', 'untimed', 8)
    run = { ...run, gold: 200, hp: 40 }
    const potion = buyShopItem(run, 'potion')
    expect(potion.ok).toBe(true)
    expect(potion.run.hp).toBe(75)
    expect(potion.run.gold).toBe(160)

    const elixir = buyShopItem(potion.run, 'elixir')
    expect(elixir.ok).toBe(true)
    expect(elixir.run.hp).toBe(100)
    expect(elixir.run.gold).toBe(75)

    const aegis = buyShopItem(elixir.run, 'aegis')
    expect(aegis.ok).toBe(true)
    expect(aegis.run.shield).toBe(true)
    expect(aegis.run.gold).toBe(20)

    expect(buyShopItem(aegis.run, 'potion').reason).toBe('gold')
    expect(buyShopItem({ ...aegis.run, gold: 90 }, 'aegis').reason).toBe('shield')
    expect(buyShopItem({ ...aegis.run, gold: 90, hp: 100 }, 'elixir').reason).toBe('full')
  })

  it('persists HP, shield, and gold across stages', () => {
    let run = createRun('citadel', 'timed', 11)
    let battle = createBattle(run)
    const miss = applyAdventureMiss(battle)
    battle = { ...miss.battle, shield: false }
    run = completeStage({ ...run, hp: battle.playerHp }, { ...battle, enemyHp: 0 })
    expect(run.hp).toBe(100 - counterDamage('citadel', 'standard'))
    expect(run.stage).toBe(2)
    expect(run.gold).toBeGreaterThan(0)
    expect(run.stagesCleared).toBe(1)

    const next = createBattle(run)
    expect(next.playerHp).toBe(run.hp)
    expect(next.slot).toBe(2)
    expect(next.enemyHp).toBe(stageDef('citadel', 2).enemy.maxHp)

    run = { ...run, shield: true, hp: 51 }
    const carried = createBattle(run)
    expect(carried.playerHp).toBe(51)
    expect(carried.shield).toBe(true)
  })

  it('softens gentle meadow puzzles with generous clues', () => {
    const puzzle: Puzzle = {
      puzzle: Array.from({ length: 81 }, (_, i) => (i < 30 ? 1 : 0)),
      solution: Array.from({ length: 81 }, () => 1),
      difficulty: 'easy',
      clues: 30,
      seed: 1,
      techniques: [],
    }
    const soft = softenGentlePuzzle(puzzle)
    expect(soft.clues).toBeGreaterThanOrEqual(52)
    expect(soft.puzzle.filter(Boolean).length).toBe(soft.clues)
  })
})

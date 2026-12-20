import { useMemo, useState } from 'react'
import {
  buyShopItem,
  completeStage,
  createRun,
  syncBattleToRun,
  type AdventureClock,
  type AdventureRun,
  type BattleState,
  type ShopItemId,
  type WorldId,
} from '../engine/adventure'
import {
  loadAdventureClock,
  loadAdventureProgress,
  loadAdventureRun,
  recordStageClear,
  saveAdventureClock,
  saveAdventureRun,
} from '../game/adventureStore'
import type { KeyValueStore } from '../game/storage'
import { AdventureBattle } from './AdventureBattle'
import { AdventureDefeat } from './AdventureDefeat'
import { AdventureMap } from './AdventureMap'
import { AdventureWorlds } from './AdventureWorlds'

type AdventureView = 'worlds' | 'map' | 'battle' | 'defeat' | 'banked'

export function AdventureMode(props: {
  store: KeyValueStore
  sound: boolean
  onSound: (on: boolean) => void
  onHome: () => void
}) {
  const [clock, setClock] = useState<AdventureClock>(() => loadAdventureClock(props.store))
  const [progress, setProgress] = useState(() => loadAdventureProgress(props.store))
  const [run, setRun] = useState<AdventureRun | null>(() => loadAdventureRun(props.store))
  const [view, setView] = useState<AdventureView>(() => (loadAdventureRun(props.store) ? 'map' : 'worlds'))
  const [defeatTitle, setDefeatTitle] = useState('DEFEAT')

  const activeRun = useMemo(() => run, [run])

  function persist(next: AdventureRun | null) {
    setRun(next)
    saveAdventureRun(props.store, next)
  }

  function startWorld(worldId: WorldId) {
    const next = createRun(worldId, clock, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)
    persist(next)
    setView('map')
  }

  function buy(item: ShopItemId) {
    if (!run) return
    const result = buyShopItem(run, item)
    if (result.ok) persist(result.run)
  }

  function win(battle: BattleState) {
    if (!run) return
    const next = completeStage(run, battle)
    recordStageClear(props.store, run.worldId, run.stage)
    setProgress(loadAdventureProgress(props.store))
    persist(next.stage > 10 ? { ...next, active: true, stage: 11 } : next)
    setView('map')
  }

  function lose(battle: BattleState, cause: 'hp' | 'time') {
    if (!run) return
    const next = syncBattleToRun(run, battle)
    persist({ ...next, active: false })
    setDefeatTitle(cause === 'time' ? "TIME'S UP" : 'DEFEAT')
    setRun(next)
    setView('defeat')
  }

  function endRun() {
    if (!run) return
    persist({ ...run, active: false })
    setDefeatTitle('RUN BANKED')
    setView('banked')
  }

  if (view === 'battle' && activeRun && activeRun.stage <= 10) {
    return (
      <AdventureBattle
        run={activeRun}
        sound={props.sound}
        onSound={props.onSound}
        onWin={win}
        onLose={lose}
        onMap={(battle) => {
          persist(syncBattleToRun(activeRun, battle))
          setView('map')
        }}
        onHome={(battle) => {
          persist(syncBattleToRun(activeRun, battle))
          props.onHome()
        }}
      />
    )
  }

  if ((view === 'defeat' || view === 'banked') && run) {
    return (
      <AdventureDefeat
        title={defeatTitle}
        gold={run.goldEarned}
        stagesCleared={run.stagesCleared}
        onRetry={() => startWorld(run.worldId)}
        onWorlds={() => {
          persist(null)
          setView('worlds')
        }}
      />
    )
  }

  if (view === 'map' && run) {
    return (
      <AdventureMap
        run={run}
        onBattle={() => setView('battle')}
        onBuy={buy}
        onEnd={endRun}
        onWorlds={() => setView('worlds')}
      />
    )
  }

  return (
    <AdventureWorlds
      clock={clock}
      progress={progress}
      run={run?.active ? run : null}
      onClock={(next) => {
        setClock(next)
        saveAdventureClock(props.store, next)
      }}
      onWorld={startWorld}
      onContinue={() => setView('map')}
      onHome={props.onHome}
    />
  )
}

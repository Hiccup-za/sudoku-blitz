import type { AdventureRun, ShopItemId } from '../engine/adventure'
import { SHOP, stageDef, stageRole, worldById } from '../engine/adventure'

function nodeLabel(slot: number): string {
  if (slot === 5) return 'MB'
  if (slot === 10) return 'BOSS'
  return String(slot)
}

export function AdventureMap(props: {
  run: AdventureRun
  onBattle: () => void
  onBuy: (item: ShopItemId) => void
  onEnd: () => void
  onWorlds: () => void
}) {
  const world = worldById(props.run.worldId)
  const cleared = props.run.stage > 10
  const slot = Math.min(props.run.stage, 10)
  const stage = stageDef(props.run.worldId, slot)
  const role = stageRole(slot)
  const hpPct = Math.max(0, Math.min(100, (props.run.hp / props.run.maxHp) * 100))

  return (
    <div className={`adventure-map world-${props.run.worldId}`}>
      <header className="adv-top">
        <button className="ghost-btn adv-back" onClick={props.onWorlds}>WORLDS</button>
        <h1>{world.name}</h1>
        <span className="gold-pill">{props.run.gold}g</span>
      </header>

      <div className="map-status">
        <div className="map-hp">
          <i style={{ width: `${hpPct}%` }} />
          <span>{props.run.hp} / {props.run.maxHp} HP</span>
        </div>
        {props.run.shield && <b className="shield-badge">AEGIS</b>}
      </div>

      <ol className="stage-track">
        {Array.from({ length: 10 }, (_, i) => {
          const n = i + 1
          const state = n < props.run.stage ? 'cleared' : n === props.run.stage ? 'current' : 'locked'
          return (
            <li key={n} className={`stage-node ${state} ${stageRole(n)}`}>
              <b>{nodeLabel(n)}</b>
            </li>
          )
        })}
      </ol>

      <p className="map-foe">
        {cleared ? 'WORLD CLEARED' : `${stage.enemy.name} · ${role === 'boss' ? 'WORLD BOSS' : role === 'miniboss' ? 'MINI-BOSS' : role.toUpperCase()}`}
      </p>

      <div className="camp-shop">
        {(Object.keys(SHOP) as ShopItemId[]).map((id) => {
          const item = SHOP[id]
          const disabled =
            props.run.gold < item.cost ||
            (id === 'aegis' ? props.run.shield : props.run.hp >= props.run.maxHp) ||
            cleared
          return (
            <button key={id} className="shop-btn" disabled={disabled} onClick={() => props.onBuy(id)}>
              <b>{item.name}</b>
              <em>{item.detail}</em>
              <span>{item.cost}g</span>
            </button>
          )
        })}
      </div>

      {cleared ? (
        <button className="cta-btn battle-cta" onClick={props.onWorlds}>WORLD SELECT</button>
      ) : (
        <button className="cta-btn battle-cta" onClick={props.onBattle}>
          {role === 'boss' || role === 'miniboss' ? 'BOSS BATTLE' : `BATTLE STAGE ${slot}`}
        </button>
      )}
      <button className="ghost-btn end-run" onClick={props.onEnd}>END RUN</button>
    </div>
  )
}

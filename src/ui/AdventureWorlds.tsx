import type { AdventureClock, AdventureRun, WorldId } from '../engine/adventure'
import { WORLDS } from '../engine/adventure'
import type { AdventureProgress } from '../game/adventureStore'

export function AdventureWorlds(props: {
  clock: AdventureClock
  progress: AdventureProgress
  run: AdventureRun | null
  onClock: (clock: AdventureClock) => void
  onWorld: (worldId: WorldId) => void
  onContinue: () => void
  onHome: () => void
}) {
  return (
    <div className="adventure-worlds">
      <header className="adv-top">
        <button className="ghost-btn adv-back" onClick={props.onHome}>HOME</button>
        <h1>ADVENTURE</h1>
        <span />
      </header>
      <div className="clock-toggle" role="tablist" aria-label="Adventure clock">
        <button className={props.clock === 'timed' ? 'on' : ''} onClick={() => props.onClock('timed')}>TIMED</button>
        <button className={props.clock === 'untimed' ? 'on' : ''} onClick={() => props.onClock('untimed')}>UNTIMED</button>
      </div>
      {props.run && (
        <button className="continue-run" onClick={props.onContinue}>
          CONTINUE {props.run.worldId.toUpperCase()} · STAGE {Math.min(props.run.stage, 10)} · {props.run.hp} HP
        </button>
      )}
      <div className="world-list">
        {WORLDS.map((world) => (
          <button
            key={world.id}
            className={`world-card world-${world.id}`}
            onClick={() => props.onWorld(world.id)}
          >
            <i className="world-swatch" style={{ background: `linear-gradient(135deg, ${world.colors[0]}, ${world.colors[1]} 55%, ${world.colors[2]})` }} />
            <span>
              <b>{world.name}</b>
              <em>{world.id === 'meadow' ? 'Casual · Gentle' : world.difficultyLabel}</em>
            </span>
            <strong>
              {props.progress.clearedWorlds.includes(world.id)
                ? 'CLEAR'
                : `${props.progress.highestStage[world.id] ?? 0}/10`}
            </strong>
          </button>
        ))}
      </div>
    </div>
  )
}

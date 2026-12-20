import type { EnemyShape, StageRole, WorldId } from '../engine/adventure'

export type StageFx =
  | { kind: 'idle' }
  | { kind: 'hero-attack'; damage: number; crit: boolean; overdrive: boolean; overkill: boolean }
  | { kind: 'enemy-attack'; damage: number; blocked: boolean }
  | { kind: 'ko' }

function HeroMark() {
  return (
    <svg className="fighter-art hero-art" viewBox="0 0 88 96" aria-hidden="true">
      <ellipse cx="44" cy="88" rx="22" ry="5" fill="rgba(0,0,0,0.35)" />
      <polygon points="44,8 74,30 64,78 24,78 14,30" fill="#00C2FF" />
      <polygon points="44,8 74,30 44,40 14,30" fill="#7AE7FF" />
      <polygon points="44,40 64,78 24,78" fill="#0090C4" />
      <polygon points="44,18 58,32 44,46 30,32" fill="#FFB800" />
      <polygon points="44,22 52,32 44,40 36,32" fill="#FFE08A" />
      <rect x="40" y="46" width="8" height="22" rx="2" fill="#F4F6FF" />
      <polygon points="44,42 50,50 38,50" fill="#FFB800" />
    </svg>
  )
}

function EnemyMark({ shape, role }: { shape: EnemyShape; role: StageRole }) {
  const boss = role === 'boss'
  const mini = role === 'miniboss'
  return (
    <svg className={`fighter-art enemy-art ${role}`} viewBox="0 0 120 120" aria-hidden="true">
      {(boss || mini) && (
        <g className="orbit-ring">
          <circle cx="60" cy="60" r={boss ? 52 : 44} fill="none" stroke="currentColor" strokeWidth="3" opacity="0.85" />
          <circle cx="60" cy="60" r={boss ? 42 : 36} fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.35" />
        </g>
      )}
      {boss && (
        <g className="orbit-shards">
          <polygon points="60,4 66,16 54,16" fill="#FFB800" />
          <polygon points="112,60 100,66 100,54" fill="#FF7A00" />
          <polygon points="60,116 54,104 66,104" fill="#F42C3D" />
          <polygon points="8,60 20,54 20,66" fill="#FFB800" />
        </g>
      )}
      {mini && (
        <g className="orbit-shards">
          <polygon points="60,10 65,20 55,20" fill="#FFE08A" />
          <polygon points="104,60 94,65 94,55" fill="#FF2E93" />
          <polygon points="16,60 26,55 26,65" fill="#00C2FF" />
        </g>
      )}
      {shape === 'triangle' && <polygon points="60,18 98,92 22,92" fill="currentColor" />}
      {shape === 'diamond' && <polygon points="60,14 102,60 60,106 18,60" fill="currentColor" />}
      {shape === 'hex' && <polygon points="60,14 100,36 100,84 60,106 20,84 20,36" fill="currentColor" />}
      {shape === 'prism' && (
        <>
          <polygon points="60,12 98,38 98,86 60,108 22,86 22,38" fill="currentColor" />
          <polygon points="60,12 98,38 60,52 22,38" fill="#fff" opacity="0.28" />
        </>
      )}
      {shape === 'crown' && (
        <>
          <polygon points="24,78 24,40 42,58 60,28 78,58 96,40 96,78" fill="currentColor" />
          <rect x="24" y="78" width="72" height="14" rx="3" fill="#FFB800" />
        </>
      )}
      {shape === 'dualring' && (
        <>
          <circle cx="60" cy="60" r="34" fill="currentColor" />
          <circle cx="60" cy="60" r="22" fill="#070814" opacity="0.35" />
          <circle cx="60" cy="60" r="12" fill="#fff" opacity="0.7" />
        </>
      )}
      {shape === 'octa' && (
        <>
          <polygon points="60,12 100,60 60,108 20,60" fill="currentColor" />
          <polygon points="60,12 100,60 60,60" fill="#fff" opacity="0.22" />
          <polygon points="60,60 100,60 60,108" fill="#000" opacity="0.18" />
        </>
      )}
      {shape === 'twincore' && (
        <>
          <polygon points="38,28 62,60 38,92 14,60" fill="currentColor" />
          <polygon points="82,28 106,60 82,92 58,60" fill="currentColor" opacity="0.82" />
          <circle cx="38" cy="60" r="7" fill="#fff" />
          <circle cx="82" cy="60" r="7" fill="#FFE08A" />
        </>
      )}
      {shape === 'spire' && (
        <>
          <polygon points="60,8 78,108 42,108" fill="currentColor" />
          <polygon points="60,8 78,108 60,108" fill="#000" opacity="0.18" />
          <polygon points="48,40 72,40 68,52 52,52" fill="#FFB800" />
        </>
      )}
      {shape === 'titan' && (
        <>
          <polygon points="60,16 104,40 104,84 60,108 16,84 16,40" fill="currentColor" />
          <polygon points="60,16 104,40 60,52 16,40" fill="#fff" opacity="0.25" />
          <circle cx="60" cy="64" r="16" fill="#070814" />
          <circle cx="60" cy="64" r="9" fill="#FFB800" />
        </>
      )}
      {mini && <polygon points="60,2 68,16 52,16" fill="#FFB800" />}
    </svg>
  )
}

function Landscape({ worldId }: { worldId: WorldId }) {
  if (worldId === 'meadow') {
    return (
      <svg className="stage-land" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="meadow-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b3a4a" />
            <stop offset="0.55" stopColor="#00C2FF" />
            <stop offset="1" stopColor="#FF5C8A" />
          </linearGradient>
        </defs>
        <rect width="390" height="220" fill="url(#meadow-sky)" />
        <circle cx="300" cy="58" r="28" fill="#FFE08A" />
        <polygon points="0,150 70,92 140,150" fill="#00D4AA" />
        <polygon points="90,158 180,78 270,158" fill="#00C2FF" />
        <polygon points="220,160 310,100 390,160" fill="#FF5C8A" />
        <polygon points="40,70 52,92 28,92" fill="#FFE08A" opacity="0.9" />
        <polygon points="150,48 164,74 136,74" fill="#fff" opacity="0.7" />
        <rect y="168" width="390" height="52" fill="#0d3b36" />
        <path d="M0 176 H390" stroke="#00D4AA" strokeWidth="2" opacity="0.5" />
      </svg>
    )
  }
  if (worldId === 'caverns') {
    return (
      <svg className="stage-land" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
        <rect width="390" height="220" fill="#0b1230" />
        <polygon points="20,220 48,70 76,220" fill="#3B66FF" />
        <polygon points="70,220 108,40 146,220" fill="#00C2FF" />
        <polygon points="250,220 292,52 334,220" fill="#8B3DFF" />
        <polygon points="310,220 348,88 386,220" fill="#3B66FF" />
        <polygon points="160,0 176,48 144,48" fill="#7AE7FF" opacity="0.8" />
        <polygon points="210,0 228,62 192,62" fill="#8B3DFF" opacity="0.75" />
        <rect y="176" width="390" height="44" fill="#10183a" />
        <ellipse cx="195" cy="188" rx="160" ry="16" fill="#00C2FF" opacity="0.12" />
      </svg>
    )
  }
  if (worldId === 'dunes') {
    return (
      <svg className="stage-land" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="dune-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a1030" />
            <stop offset="1" stopColor="#FF7A00" />
          </linearGradient>
        </defs>
        <rect width="390" height="220" fill="url(#dune-sky)" />
        <circle cx="300" cy="62" r="34" fill="#FF2E93" />
        <circle cx="300" cy="62" r="22" fill="#FFB800" />
        <polygon points="30,176 110,78 190,176" fill="#FFB800" />
        <polygon points="150,180 230,96 310,180" fill="#FF7A00" />
        <polygon points="250,70 262,150 238,150" fill="#FF2E93" />
        <polygon points="70,86 80,150 60,150" fill="#FFE08A" />
        <rect y="176" width="390" height="44" fill="#5a2208" />
      </svg>
    )
  }
  if (worldId === 'citadel') {
    return (
      <svg className="stage-land" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
        <rect width="390" height="220" fill="#160b2c" />
        <path d="M40 176 V92 Q70 48 100 92 V176" fill="none" stroke="#8B3DFF" strokeWidth="10" />
        <path d="M250 176 V80 Q290 28 330 80 V176" fill="none" stroke="#FF2E93" strokeWidth="10" />
        <polygon points="120,176 138,54 156,176" fill="#8B3DFF" />
        <polygon points="168,176 186,36 204,176" fill="#00C2FF" />
        <polygon points="214,176 228,70 242,176" fill="#FF2E93" />
        <path d="M20 40 L48 78 L36 78 L70 120" fill="none" stroke="#00C2FF" strokeWidth="2" />
        <rect y="176" width="390" height="44" fill="#120824" />
      </svg>
    )
  }
  return (
    <svg className="stage-land" viewBox="0 0 390 220" preserveAspectRatio="none" aria-hidden="true">
      <rect width="390" height="220" fill="#2a0c10" />
      <circle cx="195" cy="118" r="54" fill="none" stroke="#FF7A00" strokeWidth="6" opacity="0.8" />
      <circle cx="195" cy="118" r="36" fill="none" stroke="#FFB800" strokeWidth="4" />
      <circle cx="195" cy="118" r="16" fill="#F42C3D" />
      <polygon points="24,176 58,48 92,176" fill="#F42C3D" />
      <polygon points="300,176 338,36 376,176" fill="#FF7A00" />
      <polygon points="110,176 132,78 154,176" fill="#FFB800" />
      <rect y="176" width="390" height="44" fill="#1a0708" />
    </svg>
  )
}

function HpBar(props: { value: number; max: number; tone: 'hero' | 'enemy'; label: string }) {
  const pct = Math.max(0, Math.min(100, (props.value / props.max) * 100))
  return (
    <div className={`stage-hp ${props.tone}`}>
      <i style={{ width: `${pct}%` }} />
      <span>{props.label}</span>
    </div>
  )
}

export function BattleStage(props: {
  worldId: WorldId
  enemyName: string
  enemyShape: EnemyShape
  enemyRole: StageRole
  playerHp: number
  playerMax: number
  enemyHp: number
  enemyMax: number
  fx: StageFx
}) {
  const attacking = props.fx.kind === 'hero-attack' || props.fx.kind === 'ko'
  const enemyHit = props.fx.kind === 'hero-attack' || props.fx.kind === 'ko'
  const heroHit = props.fx.kind === 'enemy-attack' && !props.fx.blocked
  const blocked = props.fx.kind === 'enemy-attack' && props.fx.blocked
  const overdrive = props.fx.kind === 'hero-attack' && props.fx.overdrive
  const ko = props.fx.kind === 'ko'

  return (
    <div className={`battle-stage world-${props.worldId} ${attacking ? 'hero-strike' : ''} ${heroHit ? 'hero-hurt' : ''} ${enemyHit ? 'enemy-hurt' : ''} ${ko ? 'ko' : ''} ${overdrive ? 'overdrive' : ''}`}>
      <Landscape worldId={props.worldId} />
      <div className="stage-particles" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
      </div>
      <div className="stage-fighters">
        <div className={`fighter hero ${attacking ? 'lunge' : ''} ${heroHit ? 'recoil' : ''}`}>
          <HeroMark />
          {blocked && <b className="shield-burst">BLOCKED!</b>}
          <HpBar value={props.playerHp} max={props.playerMax} tone="hero" label={`${props.playerHp}/${props.playerMax}`} />
        </div>
        <div className="stage-lane">
          {props.fx.kind === 'hero-attack' && (
            <b className={`energy-bolt ${props.fx.overdrive ? 'beam' : ''} ${props.fx.crit ? 'crit' : ''}`} />
          )}
          {props.fx.kind === 'enemy-attack' && !props.fx.blocked && <b className="enemy-bolt" />}
          {props.fx.kind === 'ko' && <b className="energy-bolt finisher" />}
          {props.fx.kind === 'hero-attack' && (
            <em className={`dmg-float enemy-dmg ${props.fx.crit ? 'crit' : ''}`}>
              {props.fx.crit ? `CRIT -${props.fx.damage}!` : `-${props.fx.damage}`}
            </em>
          )}
          {props.fx.kind === 'enemy-attack' && (
            <em className={`dmg-float hero-dmg ${props.fx.blocked ? 'blocked' : ''}`}>
              {props.fx.blocked ? 'BLOCKED!' : `-${props.fx.damage} HP`}
            </em>
          )}
          {props.fx.kind === 'ko' && <em className="dmg-float ko-stamp">KO!</em>}
        </div>
        <div className={`fighter enemy ${props.enemyRole} ${enemyHit ? 'recoil' : ''} ${props.fx.kind === 'enemy-attack' ? 'lunge' : ''} ${ko ? 'shatter' : ''}`}>
          <EnemyMark shape={props.enemyShape} role={props.enemyRole} />
          <strong>{props.enemyName}</strong>
          <HpBar
            value={props.enemyHp}
            max={props.enemyMax}
            tone="enemy"
            label={props.enemyHp <= 0 ? 'BREAK' : `${props.enemyHp}/${props.enemyMax}`}
          />
        </div>
      </div>
    </div>
  )
}

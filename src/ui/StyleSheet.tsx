import type { GameplayPrefs, TileStyle } from '../game/prefs'
import { TILE_COLORS } from './tiles'

const PREVIEW = [5, 4, 9, 3, 1, 6, 8, 2, 7]

function MiniPreview({ style }: { style: TileStyle }) {
  return (
    <span className={`style-preview ${style}`}>
      {PREVIEW.map((digit) => (
        <i key={digit} style={style === 'color' ? { background: TILE_COLORS[digit] } : undefined}>
          {digit}
        </i>
      ))}
    </span>
  )
}

function Toggle(props: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button className="pref-row" onClick={props.onToggle} aria-pressed={props.on}>
      <span>{props.label}</span>
      <span className={`ios-switch ${props.on ? 'on' : ''}`}>
        <i />
      </span>
    </button>
  )
}

export function StyleSheet(props: {
  style: TileStyle
  prefs: GameplayPrefs
  onClose: () => void
  onStyle: (style: TileStyle) => void
  onPrefs: (prefs: GameplayPrefs) => void
}) {
  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Themes and options">
        <div className="sheet-header">
          <h2>Themes & Options</h2>
          <button className="sheet-close" onClick={props.onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="sheet-body">
          <div className="style-cards">
            <button
              className={`style-card ${props.style === 'color' ? 'active' : ''}`}
              onClick={() => props.onStyle('color')}
            >
              <MiniPreview style="color" />
              <strong>Colour Tiles</strong>
            </button>
            <button
              className={`style-card ${props.style === 'classic' ? 'active' : ''}`}
              onClick={() => props.onStyle('classic')}
            >
              <MiniPreview style="classic" />
              <strong>Classic Black & White</strong>
            </button>
          </div>

          <div className="pref-list">
            <Toggle
              label="Highlight matching numbers"
              on={props.prefs.highlightMatches}
              onToggle={() => props.onPrefs({ ...props.prefs, highlightMatches: !props.prefs.highlightMatches })}
            />
            <Toggle
              label="Auto-clear pencil marks"
              on={props.prefs.autoClearNotes}
              onToggle={() => props.onPrefs({ ...props.prefs, autoClearNotes: !props.prefs.autoClearNotes })}
            />
            <Toggle
              label="Show timer"
              on={props.prefs.showTimer}
              onToggle={() => props.onPrefs({ ...props.prefs, showTimer: !props.prefs.showTimer })}
            />
            <Toggle
              label="Sound effects"
              on={props.prefs.sound}
              onToggle={() => props.onPrefs({ ...props.prefs, sound: !props.prefs.sound })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

import type { GameplayPrefs, TileStyle } from '../game/prefs'
import { tileFill } from './tiles'

const PREVIEW = [1, 2, 3, 4, 5, 6, 7, 8, 9]

function MiniPreview({ style }: { style: TileStyle }) {
  return (
    <span className={`style-preview ${style}`}>
      {PREVIEW.map((digit) => (
        <i key={digit} style={{ background: tileFill(style, digit) ?? '#2c3140' }}>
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
  const styles: { id: TileStyle; label: string; copy: string }[] = [
    { id: 'color', label: 'Colour Tiles', copy: 'Vibrant MobilityWare palette' },
    { id: 'classic', label: 'Classic Dark', copy: 'Refined monochrome tiles' },
    { id: 'midnight', label: 'Midnight Muted', copy: 'Low-glare jewel tones' },
  ]

  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <div className="sheet style-sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Style and preferences">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>Style & Preferences</h2>
          <p className="muted">Choose a tile look and tune the board feel.</p>
        </div>

        <div className="style-cards">
          {styles.map((item) => (
            <button
              key={item.id}
              className={`style-card ${props.style === item.id ? 'active' : ''}`}
              onClick={() => props.onStyle(item.id)}
            >
              <MiniPreview style={item.id} />
              <strong>{item.label}</strong>
              <span>{item.copy}</span>
            </button>
          ))}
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
            label="Subtle sound effects"
            on={props.prefs.sound}
            onToggle={() => props.onPrefs({ ...props.prefs, sound: !props.prefs.sound })}
          />
        </div>
      </div>
    </div>
  )
}

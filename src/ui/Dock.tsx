export type DockId = 'daily' | 'notes' | 'play' | 'hint' | 'style'

function CrownIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.2 17.6 3 8.4l5.1 3.4L12 5.2l3.9 6.6L21 8.4l-1.2 9.2H4.2Zm.4 1.8h14.8v1.8H4.6v-1.8Z"
      />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 17.3V20h2.7l9.7-9.7-2.7-2.7L4 17.3Zm15.7-9.1a.8.8 0 0 0 0-1.1l-1.8-1.8a.8.8 0 0 0-1.1 0l-1.5 1.5 2.9 2.9 1.5-1.5Z"
      />
    </svg>
  )
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3a6.2 6.2 0 0 0-3.6 11.2c.5.4.8 1 .8 1.6v.4h5.6v-.4c0-.6.3-1.2.8-1.6A6.2 6.2 0 0 0 12 3Zm-2.4 14.4h4.8V19a1.4 1.4 0 0 1-1.4 1.4h-2A1.4 1.4 0 0 1 9.6 19v-1.6Z"
      />
    </svg>
  )
}

function BrushIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.7 4.3a1.6 1.6 0 0 0-2.3 0l-7.2 7.2 2.3 2.3 7.2-7.2a1.6 1.6 0 0 0 0-2.3ZM9.4 12.6 7.2 17c-.3.7.4 1.4 1.1 1.1l4.4-2.2-3.3-3.3Z"
      />
    </svg>
  )
}

export function Dock(props: {
  notesOn: boolean
  hintGlow: boolean
  active: DockId | null
  onDaily: () => void
  onNotes: () => void
  onPlay: () => void
  onHint: () => void
  onStyle: () => void
}) {
  return (
    <nav className="dock" aria-label="Game dock">
      <button
        className={`dock-btn ${props.active === 'daily' ? 'active' : ''}`}
        onClick={props.onDaily}
        aria-label="Daily"
      >
        <span className="dock-icon gold">
          <CrownIcon />
        </span>
        <span>Daily</span>
      </button>
      <button
        className={`dock-btn ${props.notesOn ? 'active' : ''}`}
        onClick={props.onNotes}
        aria-pressed={props.notesOn}
        aria-label="Notes"
      >
        <span className="dock-icon">
          <PencilIcon />
        </span>
        <span>Notes</span>
      </button>
      <button
        className={`dock-btn play ${props.active === 'play' ? 'active' : ''}`}
        onClick={props.onPlay}
        aria-label="Play"
      >
        <span className="mini-grid" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>Play</span>
      </button>
      <button
        className={`dock-btn ${props.hintGlow ? 'hint-glow' : ''}`}
        onClick={props.onHint}
        aria-label="Hint"
      >
        <span className="dock-icon gold">
          <BulbIcon />
        </span>
        <span>Hint</span>
      </button>
      <button
        className={`dock-btn ${props.active === 'style' ? 'active' : ''}`}
        onClick={props.onStyle}
        aria-label="Style"
      >
        <span className="dock-icon">
          <BrushIcon />
        </span>
        <span>Style</span>
      </button>
    </nav>
  )
}

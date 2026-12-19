export function CrownIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.2 17.6 3 8.4l5.1 3.4L12 5.2l3.9 6.6L21 8.4l-1.2 9.2H4.2Zm.4 1.8h14.8v1.8H4.6v-1.8Z"
      />
    </svg>
  )
}

export function UndoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7.2 8.2H14a5 5 0 1 1 0 10H9.2v-1.8H14a3.2 3.2 0 1 0 0-6.4H7.2l2.3 2.3-1.3 1.3L3.6 9.3l4.6-4.6 1.3 1.3-2.3 2.2Z"
      />
    </svg>
  )
}

export function EraseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.4 4.6 20 9.2a1.6 1.6 0 0 1 0 2.3l-7.4 7.4H7.2L3.4 15a1.6 1.6 0 0 1 0-2.3l9.7-9.7a1.6 1.6 0 0 1 2.3 0ZM8 16.9h3.8l5.7-5.7-3.8-3.8L8 13.1v3.8Z"
      />
    </svg>
  )
}

export function NotesIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 17.3V20h2.7l9.7-9.7-2.7-2.7L4 17.3Zm15.7-9.1a.8.8 0 0 0 0-1.1l-1.8-1.8a.8.8 0 0 0-1.1 0l-1.5 1.5 2.9 2.9 1.5-1.5Z"
      />
    </svg>
  )
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 5h3.2v14H7V5Zm6.8 0H17v14h-3.2V5Z" />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 10V8a4 4 0 1 1 8 0v2h1.2A1.8 1.8 0 0 1 19 11.8v7.4A1.8 1.8 0 0 1 17.2 21H6.8A1.8 1.8 0 0 1 5 19.2v-7.4A1.8 1.8 0 0 1 6.8 10H8Zm1.8 0h4.4V8a2.2 2.2 0 1 0-4.4 0v2Z"
      />
    </svg>
  )
}

export function MiniGridIcon({ size }: { size: 4 | 6 }) {
  const cells = size * size
  return (
    <span className={`geo-grid size-${size}`} aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  )
}

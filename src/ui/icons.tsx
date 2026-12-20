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

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 5h3.2v14H7V5Zm6.8 0H17v14h-3.2V5Z" />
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

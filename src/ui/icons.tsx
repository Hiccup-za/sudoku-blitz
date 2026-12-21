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

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d={d} />
    </svg>
  )
}

export function BackIcon() {
  return <Icon d="M14.8 5.2 8 12l6.8 6.8 1.6-1.6L11.2 12l5.2-5.2z" />
}

export function BoltIcon() {
  return <Icon d="M13.2 2 4 13.4h6.1L9.4 22 20 9.8h-6.4L13.2 2Z" />
}

export function UndoIcon() {
  return <Icon d="M7.2 8.2H14a5 5 0 1 1 0 10H9.2v-1.8H14a3.2 3.2 0 1 0 0-6.4H7.2l2.3 2.3-1.3 1.3L3.6 9.3l4.6-4.6 1.3 1.3-2.3 2.2Z" />
}

export function EraseIcon() {
  return <Icon d="M15.4 4.6 20 9.2a1.6 1.6 0 0 1 0 2.3l-7.4 7.4H7.2L3.4 15a1.6 1.6 0 0 1 0-2.3l9.7-9.7a1.6 1.6 0 0 1 2.3 0ZM8 16.9h3.8l5.7-5.7-3.8-3.8L8 13.1v3.8Z" />
}

export function NotesIcon() {
  return <Icon d="M4 17.3V20h2.7l9.7-9.7-2.7-2.7L4 17.3Zm15.7-9.1a.8.8 0 0 0 0-1.1l-1.8-1.8a.8.8 0 0 0-1.1 0l-1.5 1.5 2.9 2.9 1.5-1.5Z" />
}

export function HintIcon() {
  return <Icon d="M12 2.8a6.7 6.7 0 0 0-3.9 12.1v2.3h7.8v-2.3A6.7 6.7 0 0 0 12 2.8Zm-3.2 16h6.4v1.7a.9.9 0 0 1-.9.9H9.7a.9.9 0 0 1-.9-.9v-1.7Z" />
}

export function OptionsIcon() {
  return <Icon d="M4 6.2h8.3a2.8 2.8 0 0 1 5.4 0H20v2h-2.3a2.8 2.8 0 0 1-5.4 0H4v-2Zm0 9.6h2.3a2.8 2.8 0 0 1 5.4 0H20v2h-8.3a2.8 2.8 0 0 1-5.4 0H4v-2Z" />
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 9.2h3.1L12 5.4v13.2L7.1 14.8H4V9.2Z" />
      <path
        fill="currentColor"
        d={
          on
            ? 'M15.1 8.2a4.4 4.4 0 0 1 0 7.6l-1-1.5a2.6 2.6 0 0 0 0-4.6l1-1.5Zm2.3-2.3a7.2 7.2 0 0 1 0 12.2l-1-1.5a5.4 5.4 0 0 0 0-9.2l1-1.5Z'
            : 'm15.2 9.1 1.3-1.3 1.4 1.4 1.4-1.4 1.3 1.3-1.4 1.4 1.4 1.4-1.3 1.3-1.4-1.4-1.4 1.4-1.3-1.3 1.4-1.4-1.4-1.4Z'
        }
      />
    </svg>
  )
}

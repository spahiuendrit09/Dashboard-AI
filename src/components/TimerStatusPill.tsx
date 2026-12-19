import { memo } from 'react'
import { formatClock, useTimerMeta, useTimerRemaining } from '../store/timerStore'

const PillClock = memo(function PillClock() {
  const remaining = useTimerRemaining()
  return <span>{formatClock(remaining)}</span>
})

export const TimerStatusPill = memo(function TimerStatusPill({
  onClick,
}: {
  onClick: () => void
}) {
  const meta = useTimerMeta()
  const fullSec = (meta.phase === 'focus' ? meta.focusMinutes : meta.breakMinutes) * 60
  const show = meta.running || meta.remainingSec < fullSec
  if (!show) return null
  return (
    <button
      type="button"
      className="timer-pill"
      onClick={onClick}
      aria-label="Zum Fokus-Timer"
    >
      <span>{meta.phase === 'focus' ? 'Fokus' : 'Pause'}</span>
      <PillClock />
    </button>
  )
})

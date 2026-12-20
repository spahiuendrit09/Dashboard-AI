import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Lock, Volume2, VolumeX } from 'lucide-react'
import { formatClock, timerStore, useTimerMeta, useTimerRemaining } from '../store/timerStore'
import { audioStore, useAudioState } from '../store/audioStore'
import { hapticSuccess, hapticTap } from '../utils/haptics'
import type { FocusGoal } from '../types'

interface FocusLockScreenProps {
  open: boolean
  goals: FocusGoal[]
  onUnlock: () => void
}

const HOLD_MS = 3000

export function FocusLockScreen({ open, goals, onUnlock }: FocusLockScreenProps) {
  const meta = useTimerMeta()
  const remaining = useTimerRemaining()
  const audio = useAudioState()
  const [holdPct, setHoldPct] = useState(0)
  const [holding, setHolding] = useState(false)
  const holdStartRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null)
  const prevRunningRef = useRef(meta.running)

  const totalSec = (meta.phase === 'focus' ? meta.focusMinutes : meta.breakMinutes) * 60
  const pct = totalSec > 0 ? Math.max(0, Math.min(100, ((totalSec - remaining) / totalSec) * 100)) : 0
  const activeGoal = goals.find((g) => !g.done)

  // Automatisch entsperren, sobald der Fokus-Timer abgelaufen ist
  useEffect(() => {
    if (open && prevRunningRef.current && !meta.running && remaining === 0) {
      hapticSuccess()
      onUnlock()
    }
    prevRunningRef.current = meta.running
  }, [open, meta.running, remaining, onUnlock])

  // Fullscreen, Wake Lock, Scroll-Sperre & Zurück-Button-Schutz
  useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.classList.add('is-focus-locked')

    // Best-effort Fullscreen (Blendet Android-Status/Navigationsleisten aus)
    try {
      const el = document.documentElement
      if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
        void el.requestFullscreen().catch(() => {})
      }
    } catch {
      /* ignore fullscreen block */
    }

    // Wake Lock aktivieren, damit der Timer auf dem gesperrten Handy sichtbar bleibt
    let active = true
    const acquireWake = async () => {
      try {
        if ('wakeLock' in navigator) {
          const wl = await (navigator as Navigator & { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen')
          if (!active) void wl.release().catch(() => {})
          else wakeRef.current = wl
        }
      } catch {
        /* ignore battery saver */
      }
    }
    void acquireWake()
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquireWake()
    }
    document.addEventListener('visibilitychange', onVis)

    // Android Zurück-Taste abfangen, solange Fokus-Sperre aktiv ist
    window.history.pushState({ focusLock: true }, '')
    const onPop = () => {
      window.history.pushState({ focusLock: true }, '')
      hapticTap()
    }
    window.addEventListener('popstate', onPop)

    return () => {
      active = false
      document.body.style.overflow = prevOverflow
      document.documentElement.classList.remove('is-focus-locked')
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('popstate', onPop)
      if (wakeRef.current) {
        void wakeRef.current.release().catch(() => {})
        wakeRef.current = null
      }
      try {
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          void document.exitFullscreen().catch(() => {})
        }
      } catch {
        /* ignore */
      }
    }
  }, [open])

  const cancelHold = () => {
    setHolding(false)
    setHoldPct(0)
    holdStartRef.current = null
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  const startHold = () => {
    hapticTap()
    setHolding(true)
    holdStartRef.current = performance.now()
    const tick = (now: number) => {
      if (holdStartRef.current === null) return
      const elapsed = now - holdStartRef.current
      const next = Math.min(100, (elapsed / HOLD_MS) * 100)
      setHoldPct(next)
      if (elapsed >= HOLD_MS) {
        cancelHold()
        hapticSuccess()
        onUnlock()
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelHold(), [])

  if (!open) return null

  return (
    <div className="focus-lock-overlay" role="dialog" aria-modal="true" aria-label="Fokus-Sperre aktiv">
      <div className="focus-lock-top">
        <span className="focus-lock-badge">
          <Lock size={14} /> Fokus-Sperre aktiv
        </span>
        <span className="focus-lock-phase">
          {meta.phase === 'focus' ? 'Fokuszeit' : 'Pause'}
        </span>
      </div>

      <div className="focus-lock-center">
        <div className="focus-lock-ring" style={{ '--p': pct } as CSSProperties}>
          <div className="focus-lock-time">
            <strong>{formatClock(remaining)}</strong>
            <span>{meta.running ? 'Bleib dran!' : 'Pausiert'}</span>
          </div>
        </div>

        {activeGoal && (
          <div className="focus-lock-goal">
            <span>Aktives Ziel</span>
            <strong>{activeGoal.text}</strong>
          </div>
        )}

        <div className="focus-lock-actions">
          <button
            type="button"
            className="focus-lock-pill"
            onClick={() => {
              hapticTap()
              timerStore.toggle()
            }}
          >
            {meta.running ? 'Pause' : 'Weiter'}
          </button>
          <button
            type="button"
            className="focus-lock-pill"
            onClick={() => {
              hapticTap()
              if (audio.playing) audioStore.pause()
              else audioStore.playSound(audio.activeSound ?? 'rain')
            }}
          >
            {audio.playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {audio.playing ? 'Sound an' : 'Regen-Sound'}
          </button>
        </div>
      </div>

      <div className="focus-lock-bottom">
        <p className="focus-lock-hint">
          Bildschirm bleibt während der Session gesperrt. Zum Beenden 3 Sekunden gedrückt halten.
        </p>
        <button
          type="button"
          className={`focus-unlock-btn${holding ? ' is-holding' : ''}`}
          style={{ '--hold': `${holdPct}%` } as CSSProperties}
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className="focus-unlock-fill" aria-hidden="true" />
          <span className="focus-unlock-label">
            {holding ? `Entsperren… ${Math.ceil(((100 - holdPct) / 100) * 3)}s` : '3 Sek. halten zum Entsperren'}
          </span>
        </button>
      </div>
    </div>
  )
}

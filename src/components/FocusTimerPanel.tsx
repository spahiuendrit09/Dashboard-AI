import { memo, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Button, Glass, Input, SegmentedControl, Slider, Switch } from 'glisse'
import {
  formatClock,
  timerStore,
  useTimerMeta,
  useTimerRemaining,
  type TimerPhase,
} from '../store/timerStore'
import { Lock } from 'lucide-react'
import { hapticTap } from '../utils/haptics'
import type { FocusGoal } from '../types'

const FocusRingClock = memo(function FocusRingClock({
  phase,
  totalSec,
}: {
  phase: TimerPhase
  totalSec: number
}) {
  const remaining = useTimerRemaining()
  const pct = totalSec > 0 ? Math.max(0, Math.min(100, ((totalSec - remaining) / totalSec) * 100)) : 0
  return (
    <div className="focus-ring" style={{ '--p': pct } as CSSProperties}>
      <div className="focus-time">
        <strong>{formatClock(remaining)}</strong>
        <span>{phase === 'focus' ? 'Fokuszeit' : 'Pause'}</span>
      </div>
    </div>
  )
})

interface FocusTimerPanelProps {
  focusSessions: number
  todayMinutes: number
  goals: FocusGoal[]
  onAddGoal: (text: string) => void
  onToggleGoal: (id: string) => void
  onRemoveGoal: (id: string) => void
  onSoundToggle: (enabled: boolean) => void
  onResetToday: () => void
  onOpenMusic: () => void
  onLockScreen: () => void
}

const PRESETS: { focus: number; brk: number; label: string }[] = [
  { focus: 25, brk: 5, label: '25 / 5' },
  { focus: 50, brk: 10, label: '50 / 10' },
  { focus: 15, brk: 3, label: '15 / 3' },
]

export const FocusTimerPanel = memo(function FocusTimerPanel({
  focusSessions,
  todayMinutes,
  goals,
  onAddGoal,
  onToggleGoal,
  onRemoveGoal,
  onSoundToggle,
  onResetToday,
  onOpenMusic,
  onLockScreen,
}: FocusTimerPanelProps) {
  const meta = useTimerMeta()
  const [goalText, setGoalText] = useState('')
  const [keepAwake, setKeepAwake] = useState(false)
  const [autoLock, setAutoLock] = useState(false)
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null)
  const wakeSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const totalSec = (meta.phase === 'focus' ? meta.focusMinutes : meta.breakMinutes) * 60

  useEffect(() => {
    let active = true
    const release = () => {
      if (wakeRef.current) {
        void wakeRef.current.release().catch(() => {})
        wakeRef.current = null
      }
    }
    const acquire = async () => {
      if (!keepAwake || !meta.running || !wakeSupported) {
        release()
        return
      }
      try {
        const wl = await (navigator as Navigator & { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen')
        if (!active) {
          void wl.release().catch(() => {})
        } else {
          wakeRef.current = wl
        }
      } catch {
        /* permission or battery saver denied */
      }
    }
    void acquire()
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVis)
      release()
    }
  }, [keepAwake, meta.running, wakeSupported])

  const handleGoalSubmit = (e: FormEvent) => {
    e.preventDefault()
    const clean = goalText.trim()
    if (!clean) return
    onAddGoal(clean)
    setGoalText('')
  }

  return (
    <div className="focus-box">
      <div className="focus-phase-wrap">
        <SegmentedControl
          items={[
            { value: 'focus', label: 'Fokus' },
            { value: 'break', label: 'Pause' },
          ]}
          value={meta.phase}
          onValueChange={(v) => timerStore.setPhase(v as TimerPhase)}
        />
      </div>

      <FocusRingClock phase={meta.phase} totalSec={totalSec} />

      {meta.completedNotice && (
        <div className="status-banner ok" role="status" style={{ maxWidth: 420, textAlign: 'center' }}>
          <span>{meta.completedNotice}</span>
          <div style={{ marginTop: 8 }}>
            <Button size="sm" onClick={() => timerStore.dismissNotice()}>OK</Button>
          </div>
        </div>
      )}

      <div className="focus-controls">
        <Button
          variant="filled"
          onClick={() => {
            hapticTap()
            const starting = !meta.running
            timerStore.toggle()
            if (starting && autoLock) onLockScreen()
          }}
        >
          {meta.running ? 'Pause' : 'Start'}
        </Button>
        <Button
          onClick={() => {
            hapticTap()
            timerStore.reset()
          }}
        >
          Reset
        </Button>
        <Button onClick={onOpenMusic}>Fokus-Sound</Button>
      </div>

      <Button
        variant="filled"
        icon={<Lock size={16} />}
        onClick={() => {
          hapticTap()
          if (!timerStore.getState().running) timerStore.toggle()
          onLockScreen()
        }}
      >
        Bildschirm komplett sperren
      </Button>

      <div className="focus-presets">
        <div className="chip-row" style={{ justifyContent: 'center' }}>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`preset-chip${meta.focusMinutes === p.focus && meta.breakMinutes === p.brk ? ' is-active' : ''}`}
              onClick={() => timerStore.setPreset(p.focus, p.brk)}
            >
              {p.label} Min.
            </button>
          ))}
        </div>

        <div className="focus-slider">
          <span style={{ textAlign: 'left', minWidth: 46 }}>Fokus</span>
          <Slider
            aria-label="Fokusdauer in Minuten"
            min={5}
            max={90}
            step={5}
            value={meta.focusMinutes}
            onValueChange={(v) => timerStore.setPreset(v, meta.breakMinutes)}
          />
          <span>{meta.focusMinutes} min</span>
        </div>

        <div className="focus-slider">
          <span style={{ textAlign: 'left', minWidth: 46 }}>Pause</span>
          <Slider
            aria-label="Pausendauer in Minuten"
            min={1}
            max={30}
            step={1}
            value={meta.breakMinutes}
            onValueChange={(v) => timerStore.setPreset(meta.focusMinutes, v)}
          />
          <span>{meta.breakMinutes} min</span>
        </div>

        <div className="studio-item" style={{ width: '100%' }}>
          <div className="studio-item-meta">
            <strong>Sanfter Hinweis-Ton</strong>
            <span>Spielt einen ruhigen Klang am Session-Ende</span>
          </div>
          <Switch
            aria-label="Hinweis-Ton aktivieren"
            checked={meta.soundEnabled}
            onCheckedChange={(v) => {
              timerStore.setSoundEnabled(v)
              onSoundToggle(v)
            }}
          />
        </div>

        <div className="studio-item" style={{ width: '100%' }}>
          <div className="studio-item-meta">
            <strong>Beim Start automatisch sperren</strong>
            <span>Vollbild-Fokus-Sperre aktiviert sich automatisch</span>
          </div>
          <Switch
            aria-label="Beim Start automatisch sperren"
            checked={autoLock}
            onCheckedChange={(v) => {
              hapticTap()
              setAutoLock(v)
            }}
          />
        </div>

        {wakeSupported && (
          <div className="studio-item" style={{ width: '100%' }}>
            <div className="studio-item-meta">
              <strong>Bildschirm an lassen</strong>
              <span>Verhindert Sperre während der Fokuszeit</span>
            </div>
            <Switch
              aria-label="Bildschirm wach halten"
              checked={keepAwake}
              onCheckedChange={(v) => {
                hapticTap()
                setKeepAwake(v)
              }}
            />
          </div>
        )}
      </div>

      <div className="stat-row" style={{ width: '100%', maxWidth: 480, marginBottom: 0 }}>
        <Glass className="stat-tile is-flat">
          <span className="stat-label">Heute</span>
          <strong className="stat-value">{todayMinutes} Min.</strong>
          <span className="stat-sub">Fokuszeit</span>
        </Glass>
        <Glass className="stat-tile is-flat">
          <span className="stat-label">Sessions</span>
          <strong className="stat-value">{focusSessions}</strong>
          <span className="stat-sub">abgeschlossen</span>
        </Glass>
        <Glass className="stat-tile is-flat">
          <span className="stat-label">Aktion</span>
          <Button size="sm" onClick={onResetToday} style={{ marginTop: 4 }}>Zurücksetzen</Button>
        </Glass>
      </div>

      <Glass className="bento-card is-plain" style={{ width: '100%', maxWidth: 520 }}>
        <div className="bento-head">
          <span className="eyebrow">Aktive Session-Ziele</span>
          <span className="hint nomargin">
            {goals.filter((g) => g.done).length} / {goals.length}
          </span>
        </div>
        <form className="quick-form" onSubmit={handleGoalSubmit}>
          <Input
            placeholder="Woran arbeite ich jetzt genau?"
            value={goalText}
            onValueChange={setGoalText}
          />
          <Button type="submit" variant="filled">Hinzufügen</Button>
        </form>
        <ul className="task-list">
          {goals.length === 0 && (
            <li className="empty">Noch kein Session-Ziel gesetzt.</li>
          )}
          {goals.map((g) => (
            <li key={g.id} className={`task-row${g.done ? ' is-done' : ''}`}>
              <button
                type="button"
                className="check"
                role="checkbox"
                aria-checked={g.done}
                aria-label={g.done ? 'Als offen markieren' : 'Als erledigt markieren'}
                onClick={() => onToggleGoal(g.id)}
              >
                <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                </svg>
              </button>
              <span className="task-title">{g.text}</span>
              <Button size="sm" onClick={() => onRemoveGoal(g.id)} aria-label="Ziel löschen">×</Button>
            </li>
          ))}
        </ul>
      </Glass>
    </div>
  )
})

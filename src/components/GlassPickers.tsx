import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Glass } from 'glisse'
import { Calendar as CalendarIcon, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react'

export interface GlassSelectItem {
  value: string
  label: string
}

interface GlassSelectProps {
  items: GlassSelectItem[]
  value: string
  onValueChange: (value: string) => void
  size?: 'sm' | 'md'
  className?: string
  'aria-label'?: string
  placeholder?: string
  disabled?: boolean
}

const MONTH_NAMES = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
]
const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const WEEKDAY_LABEL = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.']
const MONTH_SHORT = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.']

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function toYmd(y: number, m0: number, d: number) {
  return `${y}-${pad2(m0 + 1)}-${pad2(d)}`
}

function parseYmd(val: string): { y: number; m0: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val || '')
  if (!m) return null
  const y = Number(m[1])
  const m0 = Number(m[2]) - 1
  const d = Number(m[3])
  if (!y || m0 < 0 || m0 > 11 || d < 1 || d > 31) return null
  return { y, m0, d }
}

function formatDisplayDate(val: string): string {
  const p = parseYmd(val)
  if (!p) return ''
  const dt = new Date(p.y, p.m0, p.d)
  return `${WEEKDAY_LABEL[dt.getDay()]} ${p.d}. ${MONTH_SHORT[p.m0]}`
}

function todayYmd() {
  const now = new Date()
  return toYmd(now.getFullYear(), now.getMonth(), now.getDate())
}

function useEscapeClose(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
}

/**
 * Custom Liquid Glass Dropdown (ersetzt natives Android <select>-Menü vollständig).
 */
export const GlassSelect = memo(function GlassSelect({
  items,
  value,
  onValueChange,
  size = 'md',
  className = '',
  'aria-label': ariaLabel,
  placeholder = 'Auswählen…',
  disabled = false,
}: GlassSelectProps) {
  const [open, setOpen] = useState(false)
  useEscapeClose(open, () => setOpen(false))

  const selected = useMemo(() => items.find((i) => i.value === value), [items, value])

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`gp-trigger${size === 'sm' ? ' is-sm' : ''}${className ? ` ${className}` : ''}`}
        onClick={() => !disabled && setOpen(true)}
      >
        <span className={`gp-trigger-label${selected ? '' : ' is-placeholder'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={size === 'sm' ? 14 : 16} className="gp-trigger-icon" aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div className="gp-overlay" role="dialog" aria-modal="true" aria-label={ariaLabel ?? 'Auswählen'} onClick={() => setOpen(false)}>
            <Glass className="gp-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="gp-grab" aria-hidden="true" />
              <div className="gp-head">
                <strong>{ariaLabel || 'Auswählen'}</strong>
                <button type="button" className="gp-icon-btn" aria-label="Schließen" onClick={() => setOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div className="gp-list" role="listbox">
                {items.map((item) => {
                  const active = item.value === value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`gp-option${active ? ' is-active' : ''}`}
                      onClick={() => {
                        onValueChange(item.value)
                        setOpen(false)
                      }}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span className="gp-check">
                          <Check size={14} />
                        </span>
                      ) : (
                        <span className="gp-radio" aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>
            </Glass>
          </div>,
          document.body,
        )}
    </>
  )
})

interface GlassDatePickerProps {
  value: string
  onValueChange: (value: string) => void
  size?: 'sm' | 'md'
  className?: string
  'aria-label'?: string
  placeholder?: string
  disabled?: boolean
}

/**
 * Custom Liquid Glass Kalender-Auswahl (ersetzt den grauen Android Material-DatePicker vollständig).
 */
export const GlassDatePicker = memo(function GlassDatePicker({
  value,
  onValueChange,
  size = 'md',
  className = '',
  'aria-label': ariaLabel,
  placeholder = 'Datum',
  disabled = false,
}: GlassDatePickerProps) {
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(() => parseYmd(value)?.y ?? new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => parseYmd(value)?.m0 ?? new Date().getMonth())

  useEscapeClose(open, () => setOpen(false))

  const openPicker = () => {
    if (disabled) return
    const p = parseYmd(value)
    const now = new Date()
    setViewYear(p?.y ?? now.getFullYear())
    setViewMonth(p?.m0 ?? now.getMonth())
    setOpen(true)
  }

  const today = todayYmd()
  const display = formatDisplayDate(value)

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1)
    const offset = (first.getDay() + 6) % 7 // Montag = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const out: ({ ymd: string; day: number } | null)[] = []
    for (let i = 0; i < offset; i++) out.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({ ymd: toYmd(viewYear, viewMonth, d), day: d })
    }
    return out
  }, [viewYear, viewMonth])

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`gp-trigger gp-date-trigger${size === 'sm' ? ' is-sm' : ''}${className ? ` ${className}` : ''}`}
        onClick={openPicker}
      >
        <CalendarIcon size={size === 'sm' ? 14 : 15} className="gp-trigger-lead" aria-hidden="true" />
        <span className={`gp-trigger-label${display ? '' : ' is-placeholder'}`}>
          {display || placeholder}
        </span>
      </button>

      {open &&
        createPortal(
          <div className="gp-overlay" role="dialog" aria-modal="true" aria-label={ariaLabel ?? 'Datum wählen'} onClick={() => setOpen(false)}>
            <Glass className="gp-sheet gp-cal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="gp-grab" aria-hidden="true" />
              <div className="gp-head gp-cal-top">
                <div>
                  <span className="gp-cal-year">{viewYear}</span>
                  <strong>{display || `${placeholder} wählen`}</strong>
                </div>
                <button type="button" className="gp-icon-btn" aria-label="Schließen" onClick={() => setOpen(false)}>
                  <X size={16} />
                </button>
              </div>

              <div className="gp-cal-nav">
                <button type="button" className="gp-icon-btn" aria-label="Vorheriger Monat" onClick={() => shiftMonth(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <span className="gp-cal-month">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button type="button" className="gp-icon-btn" aria-label="Nächster Monat" onClick={() => shiftMonth(1)}>
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="gp-cal-weekdays">
                {WEEKDAY_SHORT.map((wd) => (
                  <span key={wd}>{wd}</span>
                ))}
              </div>

              <div className="gp-cal-grid">
                {cells.map((cell, idx) =>
                  cell ? (
                    <button
                      key={cell.ymd}
                      type="button"
                      className={`gp-cal-day${cell.ymd === value ? ' is-selected' : ''}${cell.ymd === today ? ' is-today' : ''}`}
                      onClick={() => {
                        onValueChange(cell.ymd)
                        setOpen(false)
                      }}
                    >
                      {cell.day}
                    </button>
                  ) : (
                    <span key={`empty-${idx}`} className="gp-cal-empty" />
                  ),
                )}
              </div>

              <div className="gp-cal-foot">
                <button
                  type="button"
                  className="gp-foot-btn is-muted"
                  onClick={() => {
                    onValueChange('')
                    setOpen(false)
                  }}
                >
                  Löschen
                </button>
                <div className="gp-foot-right">
                  <button
                    type="button"
                    className="gp-foot-btn"
                    onClick={() => {
                      onValueChange(today)
                      setOpen(false)
                    }}
                  >
                    Heute
                  </button>
                  <button type="button" className="gp-foot-btn is-primary" onClick={() => setOpen(false)}>
                    Fertig
                  </button>
                </div>
              </div>
            </Glass>
          </div>,
          document.body,
        )}
    </>
  )
})

interface GlassTimePickerProps {
  value: string
  onValueChange: (value: string) => void
  size?: 'sm' | 'md'
  className?: string
  'aria-label'?: string
  disabled?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i))
const MINUTES = Array.from({ length: 60 }, (_, i) => pad2(i))

/**
 * Custom Liquid Glass Zeit-Auswahl (ersetzt den grauen Android Material-TimePicker vollständig).
 */
export const GlassTimePicker = memo(function GlassTimePicker({
  value,
  onValueChange,
  size = 'md',
  className = '',
  'aria-label': ariaLabel,
  disabled = false,
}: GlassTimePickerProps) {
  const [open, setOpen] = useState(false)
  const [selH, setSelH] = useState('09')
  const [selM, setSelM] = useState('00')
  const hRef = useRef<HTMLDivElement>(null)
  const mRef = useRef<HTMLDivElement>(null)

  useEscapeClose(open, () => setOpen(false))

  const openPicker = () => {
    if (disabled) return
    const m = /^(\d{1,2}):(\d{2})$/.exec(value || '')
    setSelH(m ? pad2(Math.min(23, Math.max(0, Number(m[1])))) : '09')
    setSelM(m ? pad2(Math.min(59, Math.max(0, Number(m[2])))) : '00')
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => {
      hRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'center' })
      mRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'center' })
    }, 30)
    return () => window.clearTimeout(id)
  }, [open])

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`gp-trigger gp-date-trigger${size === 'sm' ? ' is-sm' : ''}${className ? ` ${className}` : ''}`}
        onClick={openPicker}
      >
        <Clock size={size === 'sm' ? 14 : 15} className="gp-trigger-lead" aria-hidden="true" />
        <span className={`gp-trigger-label${value ? '' : ' is-placeholder'}`}>
          {value || 'Zeit'}
        </span>
      </button>

      {open &&
        createPortal(
          <div className="gp-overlay" role="dialog" aria-modal="true" aria-label={ariaLabel ?? 'Uhrzeit wählen'} onClick={() => setOpen(false)}>
            <Glass className="gp-sheet gp-time-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="gp-grab" aria-hidden="true" />
              <div className="gp-head">
                <div>
                  <span className="gp-cal-year">{ariaLabel || 'Uhrzeit'}</span>
                  <strong className="gp-time-preview">
                    {selH}:{selM}
                  </strong>
                </div>
                <button type="button" className="gp-icon-btn" aria-label="Schließen" onClick={() => setOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div className="gp-time-cols">
                <div className="gp-time-col" ref={hRef} aria-label="Stunden">
                  {HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={`gp-time-item${h === selH ? ' is-active' : ''}`}
                      onClick={() => setSelH(h)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <span className="gp-time-sep">:</span>
                <div className="gp-time-col" ref={mRef} aria-label="Minuten">
                  {MINUTES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`gp-time-item${m === selM ? ' is-active' : ''}`}
                      onClick={() => setSelM(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="gp-cal-foot">
                <button
                  type="button"
                  className="gp-foot-btn is-muted"
                  onClick={() => {
                    onValueChange('')
                    setOpen(false)
                  }}
                >
                  Löschen
                </button>
                <div className="gp-foot-right">
                  <button
                    type="button"
                    className="gp-foot-btn is-primary"
                    onClick={() => {
                      onValueChange(`${selH}:${selM}`)
                      setOpen(false)
                    }}
                  >
                    Übernehmen
                  </button>
                </div>
              </div>
            </Glass>
          </div>,
          document.body,
        )}
    </>
  )
})

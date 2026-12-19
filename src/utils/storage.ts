import { useCallback, useEffect, useRef, useState } from 'react'
import type { DueTone } from '../types'

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export const safeJsonParse = <T,>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * Debounced localStorage state hook.
 * Prevents synchronous JSON serialization/IO on every keystroke or rapid click,
 * while guaranteeing a flush before page hide/unload on Android WebView.
 */
export function useDebouncedStored<T>(key: string, initial: T, delayMs = 350) {
  const [value, setValueState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return JSON.parse(raw) as T
    } catch {
      /* ignore corrupt storage */
    }
    return initial
  })

  const latestRef = useRef<T>(value)
  const timerRef = useRef<number | null>(null)
  const dirtyRef = useRef(false)

  const flush = useCallback(() => {
    if (!dirtyRef.current) return
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    dirtyRef.current = false
    try {
      localStorage.setItem(key, JSON.stringify(latestRef.current))
    } catch {
      /* storage quota exceeded */
    }
  }, [key])

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValueState((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        latestRef.current = resolved
        dirtyRef.current = true
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current)
        }
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null
          dirtyRef.current = false
          try {
            localStorage.setItem(key, JSON.stringify(latestRef.current))
          } catch {
            /* ignore quota */
          }
        }, delayMs)
        return resolved
      })
    },
    [key, delayMs],
  )

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      flush()
    }
  }, [flush])

  return [value, setValue, flush] as const
}

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const parseYmdUtc = (ymd: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) return null
  const dt = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isFinite(dt) ? dt : null
}

export const addDaysYmd = (ymd: string, delta: number) => {
  const utc = parseYmdUtc(ymd)
  if (utc === null) return ymd
  const dt = new Date(utc + delta * 86400000)
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

export const daysUntilYmd = (ymd: string): number | null => {
  const target = parseYmdUtc(ymd)
  const today = parseYmdUtc(todayStr())
  if (target === null || today === null) return null
  return Math.round((target - today) / 86400000)
}

export function dueInfo(item: { due?: string; done: boolean }): { label: string; tone: DueTone } | null {
  if (!item.due) return null
  const dueUtc = parseYmdUtc(item.due)
  const todayUtc = parseYmdUtc(todayStr())
  if (dueUtc === null || todayUtc === null) return null
  const short = new Date(dueUtc).toLocaleDateString('de-AT', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  if (item.done) return { label: short, tone: 'later' }
  const diff = Math.round((dueUtc - todayUtc) / 86400000)
  if (diff < 0) return { label: diff === -1 ? 'Gestern fällig' : `${-diff} T. überfällig`, tone: 'late' }
  if (diff === 0) return { label: 'Heute', tone: 'today' }
  if (diff === 1) return { label: 'Morgen', tone: 'soon' }
  if (diff < 7) return { label: `in ${diff} T.`, tone: 'soon' }
  return { label: short, tone: 'later' }
}

export const copyTextSafe = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;left:-9999px;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export const downloadJson = (filename: string, data: unknown) => {
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const fmtMoney = (value: number, currency: 'EUR' | 'USD' = 'EUR') =>
  new Intl.NumberFormat('de-AT', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)

export const fmtMinutes = (mins: number) => {
  const safe = Math.max(0, Math.round(mins))
  const h = Math.floor(safe / 60)
  const m = safe % 60
  if (h === 0) return `${m} Min.`
  return m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`
}

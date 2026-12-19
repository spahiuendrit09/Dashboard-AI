import { useSyncExternalStore } from 'react'

export type TimerPhase = 'focus' | 'break'

interface TimerState {
  phase: TimerPhase
  focusMinutes: number
  breakMinutes: number
  running: boolean
  endsAt: number | null
  remainingSec: number
  completedNotice: string | null
  soundEnabled: boolean
}

type Listener = () => void

const stateListeners = new Set<Listener>()
const tickListeners = new Set<Listener>()

let intervalId: number | null = null
let onSessionComplete: ((minutes: number, phase: TimerPhase) => void) | null = null

let state: TimerState = {
  phase: 'focus',
  focusMinutes: 25,
  breakMinutes: 5,
  running: false,
  endsAt: null,
  remainingSec: 25 * 60,
  completedNotice: null,
  soundEnabled: true,
}

const emitState = () => {
  stateListeners.forEach((fn) => fn())
}
const emitTick = () => {
  tickListeners.forEach((fn) => fn())
}

function playGentleChime() {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(523.25, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.75)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.8)
    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 900)
  } catch {
    /* ignore audio restriction */
  }
}

function stopInterval() {
  if (intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }
}

function checkTick() {
  if (!state.running || state.endsAt === null) {
    stopInterval()
    return
  }
  const nextSec = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000))
  if (nextSec <= 0) {
    const finishedPhase = state.phase
    const finishedMinutes = finishedPhase === 'focus' ? state.focusMinutes : state.breakMinutes
    stopInterval()
    state = {
      ...state,
      running: false,
      endsAt: null,
      remainingSec: 0,
      completedNotice:
        finishedPhase === 'focus'
          ? `Geschafft! ${finishedMinutes} Min. Fokus abgeschlossen. Zeit für eine kurze Pause.`
          : 'Pause beendet — bereit für die nächste Fokus-Runde?',
    }
    if (state.soundEnabled) playGentleChime()
    if (onSessionComplete) onSessionComplete(finishedMinutes, finishedPhase)
    emitState()
    emitTick()
    return
  }
  if (nextSec !== state.remainingSec) {
    state = { ...state, remainingSec: nextSec }
    emitTick()
  }
}

function startInterval() {
  stopInterval()
  intervalId = window.setInterval(checkTick, 500)
}

export const timerStore = {
  setCompleteHandler(fn: ((minutes: number, phase: TimerPhase) => void) | null) {
    onSessionComplete = fn
  },
  setSoundEnabled(enabled: boolean) {
    if (state.soundEnabled === enabled) return
    state = { ...state, soundEnabled: enabled }
    emitState()
  },
  setPreset(focusMinutes: number, breakMinutes: number) {
    stopInterval()
    const safeFocus = Math.max(1, Math.min(180, Math.round(focusMinutes)))
    const safeBreak = Math.max(1, Math.min(60, Math.round(breakMinutes)))
    state = {
      ...state,
      phase: 'focus',
      focusMinutes: safeFocus,
      breakMinutes: safeBreak,
      running: false,
      endsAt: null,
      remainingSec: safeFocus * 60,
      completedNotice: null,
    }
    emitState()
    emitTick()
  },
  setPhase(phase: TimerPhase) {
    stopInterval()
    const mins = phase === 'focus' ? state.focusMinutes : state.breakMinutes
    state = {
      ...state,
      phase,
      running: false,
      endsAt: null,
      remainingSec: mins * 60,
      completedNotice: null,
    }
    emitState()
    emitTick()
  },
  toggle() {
    if (state.running) {
      const rem = state.endsAt ? Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000)) : state.remainingSec
      stopInterval()
      state = { ...state, running: false, endsAt: null, remainingSec: rem }
      emitState()
      emitTick()
      return
    }
    const baseSec =
      state.remainingSec > 0
        ? state.remainingSec
        : (state.phase === 'focus' ? state.focusMinutes : state.breakMinutes) * 60
    state = {
      ...state,
      running: true,
      remainingSec: baseSec,
      endsAt: Date.now() + baseSec * 1000,
      completedNotice: null,
    }
    startInterval()
    emitState()
    emitTick()
  },
  reset() {
    stopInterval()
    const mins = state.phase === 'focus' ? state.focusMinutes : state.breakMinutes
    state = {
      ...state,
      running: false,
      endsAt: null,
      remainingSec: mins * 60,
      completedNotice: null,
    }
    emitState()
    emitTick()
  },
  dismissNotice() {
    if (!state.completedNotice) return
    state = { ...state, completedNotice: null }
    emitState()
  },
  getState: () => state,
  getRemaining: () => state.remainingSec,
  subscribeState: (listener: Listener) => {
    stateListeners.add(listener)
    return () => stateListeners.delete(listener)
  },
  subscribeTick: (listener: Listener) => {
    tickListeners.add(listener)
    return () => tickListeners.delete(listener)
  },
}

/** Re-renders ONLY on start/pause/reset/preset/complete — NEVER every second. */
export function useTimerMeta() {
  return useSyncExternalStore(timerStore.subscribeState, timerStore.getState, timerStore.getState)
}

/** Re-renders ONLY inside the tiny clock display when seconds tick. */
export function useTimerRemaining() {
  return useSyncExternalStore(timerStore.subscribeTick, timerStore.getRemaining, timerStore.getRemaining)
}

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

import { useSyncExternalStore } from 'react'
import type { FocusSoundId } from '../types'

export interface SoundMeta {
  id: FocusSoundId
  label: string
  subtitle: string
}

export const FOCUS_SOUNDS: SoundMeta[] = [
  { id: 'rain', label: 'Regen', subtitle: 'Weiches Rauschen mit leichtem Tiefpass' },
  { id: 'lofi', label: 'Lo-Fi Pad', subtitle: 'Warme, ruhige Akkord-Fläche' },
  { id: 'brown', label: 'Brown Noise', subtitle: 'Tiefes, ablenkungsfreies Rauschen' },
  { id: 'white', label: 'White Noise', subtitle: 'Gleichmäßiger Klangteppich' },
]

interface AudioState {
  playing: boolean
  activeSound: FocusSoundId | null
  masterVolume: number
  levels: Record<FocusSoundId, number>
}

type Listener = () => void
const listeners = new Set<Listener>()

let state: AudioState = {
  playing: false,
  activeSound: null,
  masterVolume: 0.55,
  levels: {
    rain: 0.7,
    lofi: 0.5,
    brown: 0.65,
    white: 0.4,
  },
}

const emit = () => listeners.forEach((fn) => fn())

/* ---------- Offline Web Audio Graph (lazy, zero network) ---------- */
let ctx: AudioContext | null = null
let masterGain: GainNode | null = null
const activeNodes = new Map<FocusSoundId, { stop: () => void; gain: GainNode }>()

function ensureCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      masterGain = ctx.createGain()
      masterGain.gain.value = state.masterVolume
      masterGain.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    return ctx
  } catch {
    return null
  }
}

function createNoiseBuffer(audioCtx: AudioContext, kind: 'white' | 'pink' | 'brown') {
  const length = audioCtx.sampleRate * 3
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate)
  const data = buffer.getChannelData(0)
  if (kind === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  } else if (kind === 'brown') {
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      data[i] = (last + 0.02 * white) / 1.02
      last = data[i]
      data[i] *= 2.8
    }
  } else {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.96900 * b2 + white * 0.1538520
      b3 = 0.86650 * b3 + white * 0.3104856
      b4 = 0.55000 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.0168980
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
      b6 = white * 0.115926
    }
  }
  return buffer
}

function stopSoundNode(id: FocusSoundId) {
  const entry = activeNodes.get(id)
  if (!entry) return
  try {
    entry.stop()
  } catch {
    /* ignore */
  }
  activeNodes.delete(id)
}

function stopAllNodes() {
  Array.from(activeNodes.keys()).forEach(stopSoundNode)
}

function startSoundNode(id: FocusSoundId) {
  if (activeNodes.has(id)) return
  const audioCtx = ensureCtx()
  if (!audioCtx || !masterGain) return

  const gain = audioCtx.createGain()
  const level = state.levels[id] ?? 0.6
  gain.gain.setValueAtTime(0.0001, audioCtx.currentTime)
  gain.gain.linearRampToValueAtTime(level * 0.55, audioCtx.currentTime + 0.18)
  gain.connect(masterGain)

  if (id === 'lofi') {
    const freqs = [174.61, 220.0, 261.63, 329.63] // soft Fmaj7 pad
    const filter = audioCtx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 540
    filter.connect(gain)

    const oscs = freqs.map((f, idx) => {
      const osc = audioCtx.createOscillator()
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine'
      osc.frequency.value = f
      const subGain = audioCtx.createGain()
      subGain.gain.value = 0.09
      osc.connect(subGain)
      subGain.connect(filter)
      osc.start()
      return osc
    })

    activeNodes.set(id, {
      gain,
      stop: () => {
        oscs.forEach((o) => {
          try { o.stop() } catch { /* ignore */ }
          o.disconnect()
        })
        filter.disconnect()
        gain.disconnect()
      },
    })
    return
  }

  const buf = createNoiseBuffer(audioCtx, id === 'rain' ? 'pink' : id === 'brown' ? 'brown' : 'white')
  const src = audioCtx.createBufferSource()
  src.buffer = buf
  src.loop = true

  const filter = audioCtx.createBiquadFilter()
  filter.type = id === 'rain' ? 'bandpass' : 'lowpass'
  filter.frequency.value = id === 'rain' ? 1100 : id === 'brown' ? 420 : 2800
  if (id === 'rain') filter.Q.value = 0.55

  src.connect(filter)
  filter.connect(gain)
  src.start()

  activeNodes.set(id, {
    gain,
    stop: () => {
      try { src.stop() } catch { /* ignore */ }
      src.disconnect()
      filter.disconnect()
      gain.disconnect()
    },
  })
}

export const audioStore = {
  playSound(id: FocusSoundId) {
    if (state.playing && state.activeSound === id) {
      this.pause()
      return
    }
    stopAllNodes()
    state = { ...state, activeSound: id, playing: true }
    startSoundNode(id)
    emit()
  },
  togglePlay() {
    if (state.playing) {
      this.pause()
      return
    }
    const target: FocusSoundId = state.activeSound ?? 'rain'
    state = { ...state, activeSound: target, playing: true }
    startSoundNode(target)
    emit()
  },
  pause() {
    stopAllNodes()
    state = { ...state, playing: false }
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {})
    }
    emit()
  },
  stop() {
    stopAllNodes()
    state = { ...state, playing: false, activeSound: null }
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {})
    }
    emit()
  },
  setMasterVolume(vol: number) {
    const v = Math.max(0, Math.min(1, vol))
    state = { ...state, masterVolume: v }
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(v, ctx.currentTime, 0.04)
    }
    emit()
  },
  setSoundLevel(id: FocusSoundId, vol: number) {
    const v = Math.max(0, Math.min(1, vol))
    state = { ...state, levels: { ...state.levels, [id]: v } }
    const node = activeNodes.get(id)
    if (node && ctx) {
      node.gain.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.04)
    }
    emit()
  },
  getState: () => state,
  subscribe: (listener: Listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

export function useAudioState() {
  return useSyncExternalStore(audioStore.subscribe, audioStore.getState, audioStore.getState)
}

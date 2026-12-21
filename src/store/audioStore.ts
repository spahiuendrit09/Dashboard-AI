import { Capacitor } from '@capacitor/core'
import { useSyncExternalStore } from 'react'
import type { FocusSoundId } from '../types'
import { getTrackBlob, updateTrackDuration, type LocalTrackMeta } from '../utils/musicDb'

export interface SoundMeta {
  id: FocusSoundId
  label: string
  subtitle: string
}

export type RepeatMode = 'off' | 'all' | 'one'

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
  // Local MP3 player state
  currentTrack: LocalTrackMeta | null
  trackPlaying: boolean
  trackLoading: boolean
  trackError: string | null
  queue: LocalTrackMeta[]
  shuffle: boolean
  repeat: RepeatMode
  trackVolume: number
}

interface TrackProgress {
  currentTime: number
  duration: number
}

type Listener = () => void
const listeners = new Set<Listener>()
const progressListeners = new Set<Listener>()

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
  currentTrack: null,
  trackPlaying: false,
  trackLoading: false,
  trackError: null,
  queue: [],
  shuffle: false,
  repeat: 'all',
  trackVolume: 0.85,
}

let progress: TrackProgress = {
  currentTime: 0,
  duration: 0,
}

const emit = () => listeners.forEach((fn) => fn())
const emitProgress = () => progressListeners.forEach((fn) => fn())

/* ---------- Offline Web Audio Graph (Fokus-Sounds) ---------- */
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
    const freqs = [174.61, 220.0, 261.63, 329.63]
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

/* ---------- Lokaler MP3-Player (<audio>, pro Gerät isoliert) ---------- */
let audioEl: HTMLAudioElement | null = null
let activeObjectUrl: string | null = null
let loadSeq = 0

function revokeActiveUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl)
    activeObjectUrl = null
  }
}

function updateMediaSession(track: LocalTrackMeta | null) {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') return
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
  try {
    if (!track) {
      navigator.mediaSession.metadata = null
      return
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist || 'Lokale Musik',
      album: track.folder || 'Meine Musik',
    })
    navigator.mediaSession.setActionHandler('play', () => audioStore.resumeTrack())
    navigator.mediaSession.setActionHandler('pause', () => audioStore.pauseTrack())
    navigator.mediaSession.setActionHandler('previoustrack', () => audioStore.prevTrack())
    navigator.mediaSession.setActionHandler('nexttrack', () => audioStore.nextTrack())
  } catch {
    /* ignore unsupported MediaSession actions */
  }
}

function ensureAudioEl(): HTMLAudioElement {
  if (audioEl) return audioEl
  const el = new Audio()
  el.preload = 'auto'
  el.volume = state.trackVolume

  el.addEventListener('timeupdate', () => {
    const nextTime = el.currentTime || 0
    const nextDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : state.currentTrack?.duration ?? 0
    if (Math.abs(nextTime - progress.currentTime) >= 0.25 || nextDur !== progress.duration) {
      progress = { currentTime: nextTime, duration: nextDur }
      emitProgress()
    }
  })

  el.addEventListener('loadedmetadata', () => {
    const nextDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : state.currentTrack?.duration ?? 0
    progress = { currentTime: el.currentTime || 0, duration: nextDur }
    emitProgress()
    if (state.currentTrack && (!state.currentTrack.duration || state.currentTrack.duration <= 0) && nextDur > 0) {
      const id = state.currentTrack.id
      state = {
        ...state,
        currentTrack: { ...state.currentTrack, duration: nextDur },
        queue: state.queue.map((t) => (t.id === id ? { ...t, duration: nextDur } : t)),
      }
      void updateTrackDuration(id, nextDur).catch(() => {})
      emit()
    }
  })

  el.addEventListener('play', () => {
    if (!state.trackPlaying) {
      state = { ...state, trackPlaying: true, trackError: null }
      emit()
    }
  })

  el.addEventListener('pause', () => {
    if (state.trackPlaying) {
      state = { ...state, trackPlaying: false }
      emit()
    }
  })

  el.addEventListener('ended', () => {
    if (state.repeat === 'one') {
      el.currentTime = 0
      el.play().catch(() => {})
      return
    }
    audioStore.nextTrack(true)
  })

  el.addEventListener('error', () => {
    state = {
      ...state,
      trackPlaying: false,
      trackLoading: false,
      trackError: 'Die Audiodatei konnte nicht abgespielt werden.',
    }
    emit()
  })

  audioEl = el
  return el
}

function pickNextIndex(fromEnd: boolean): number {
  const { queue, currentTrack, shuffle, repeat } = state
  if (!queue.length) return -1
  const currentIdx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : -1
  if (shuffle && queue.length > 1) {
    let pick = currentIdx
    while (pick === currentIdx) {
      pick = Math.floor(Math.random() * queue.length)
    }
    return pick
  }
  const next = currentIdx + 1
  if (next < queue.length) return next
  if (repeat === 'all' || !fromEnd) return 0
  return -1
}

export const audioStore = {
  /* Fokus-Sounds */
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

  /* Lokaler MP3-Player */
  setQueue(queue: LocalTrackMeta[]) {
    state = { ...state, queue }
    emit()
  },
  async playTrack(track: LocalTrackMeta, queue?: LocalTrackMeta[]) {
    const seq = ++loadSeq
    const el = ensureAudioEl()
    const nextQueue = queue ?? (state.queue.length ? state.queue : [track])

    state = {
      ...state,
      currentTrack: track,
      queue: nextQueue,
      trackLoading: true,
      trackError: null,
    }
    progress = { currentTime: 0, duration: track.duration || 0 }
    emit()
    emitProgress()

    try {
      const blob = await getTrackBlob(track.id)
      if (seq !== loadSeq) return
      if (!blob) {
        state = {
          ...state,
          trackLoading: false,
          trackPlaying: false,
          trackError: 'Datei nicht mehr im lokalen Speicher gefunden.',
        }
        emit()
        return
      }
      revokeActiveUrl()
      activeObjectUrl = URL.createObjectURL(blob)
      el.src = activeObjectUrl
      el.volume = state.trackVolume
      updateMediaSession(track)
      await el.play()
      if (seq !== loadSeq) return
      state = { ...state, trackLoading: false, trackPlaying: true, trackError: null }
      emit()
    } catch {
      if (seq !== loadSeq) return
      state = {
        ...state,
        trackLoading: false,
        trackPlaying: false,
        trackError: 'Wiedergabe wurde blockiert – bitte erneut auf Play tippen.',
      }
      emit()
    }
  },
  resumeTrack() {
    if (!state.currentTrack) {
      if (state.queue[0]) void this.playTrack(state.queue[0])
      return
    }
    const el = ensureAudioEl()
    if (!el.src) {
      void this.playTrack(state.currentTrack)
      return
    }
    el.play().catch(() => {})
  },
  pauseTrack() {
    if (audioEl) audioEl.pause()
  },
  toggleTrackPlay() {
    if (state.trackPlaying) {
      this.pauseTrack()
    } else {
      this.resumeTrack()
    }
  },
  stopTrack() {
    loadSeq++
    if (audioEl) {
      audioEl.pause()
      audioEl.removeAttribute('src')
      audioEl.load()
    }
    revokeActiveUrl()
    updateMediaSession(null)
    state = { ...state, currentTrack: null, trackPlaying: false, trackLoading: false, trackError: null }
    progress = { currentTime: 0, duration: 0 }
    emit()
    emitProgress()
  },
  nextTrack(fromEnd = false) {
    const idx = pickNextIndex(fromEnd)
    if (idx < 0 || !state.queue[idx]) {
      if (fromEnd && audioEl) {
        audioEl.pause()
        audioEl.currentTime = 0
        progress = { ...progress, currentTime: 0 }
        state = { ...state, trackPlaying: false }
        emit()
        emitProgress()
      }
      return
    }
    void this.playTrack(state.queue[idx])
  },
  prevTrack() {
    if (audioEl && audioEl.currentTime > 3) {
      audioEl.currentTime = 0
      progress = { ...progress, currentTime: 0 }
      emitProgress()
      return
    }
    if (!state.queue.length) return
    const currentId = state.currentTrack?.id
    const currentIdx = currentId ? state.queue.findIndex((t) => t.id === currentId) : 0
    const prevIdx = currentIdx <= 0 ? state.queue.length - 1 : currentIdx - 1
    void this.playTrack(state.queue[prevIdx])
  },
  seekTo(seconds: number) {
    if (!audioEl || !Number.isFinite(seconds)) return
    const max = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : progress.duration
    const clamped = Math.max(0, Math.min(max || 0, seconds))
    audioEl.currentTime = clamped
    progress = { ...progress, currentTime: clamped }
    emitProgress()
  },
  setTrackVolume(vol: number) {
    const v = Math.max(0, Math.min(1, vol))
    state = { ...state, trackVolume: v }
    if (audioEl) audioEl.volume = v
    emit()
  },
  toggleShuffle() {
    state = { ...state, shuffle: !state.shuffle }
    emit()
  },
  cycleRepeat() {
    const order: RepeatMode[] = ['all', 'one', 'off']
    const next = order[(order.indexOf(state.repeat) + 1) % order.length]
    state = { ...state, repeat: next }
    emit()
  },
  syncRemovedTracks(removedIds: string[]) {
    if (!removedIds.length) return
    const set = new Set(removedIds)
    const nextQueue = state.queue.filter((t) => !set.has(t.id))
    state = { ...state, queue: nextQueue }
    if (state.currentTrack && set.has(state.currentTrack.id)) {
      this.stopTrack()
      return
    }
    emit()
  },
  syncUpdatedTrack(id: string, patch: Partial<Pick<LocalTrackMeta, 'title' | 'artist' | 'folder'>>) {
    const queue = state.queue.map((t) => (t.id === id ? { ...t, ...patch } : t))
    const currentTrack = state.currentTrack && state.currentTrack.id === id ? { ...state.currentTrack, ...patch } : state.currentTrack
    state = { ...state, queue, currentTrack }
    if (currentTrack) updateMediaSession(currentTrack)
    emit()
  },

  getState: () => state,
  getProgress: () => progress,
  subscribe: (listener: Listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  subscribeProgress: (listener: Listener) => {
    progressListeners.add(listener)
    return () => progressListeners.delete(listener)
  },
}

export function useAudioState() {
  return useSyncExternalStore(audioStore.subscribe, audioStore.getState, audioStore.getState)
}

/** Tickt NUR in der Fortschrittsanzeige des Players — nie in der restlichen App. */
export function useTrackProgress() {
  return useSyncExternalStore(audioStore.subscribeProgress, audioStore.getProgress, audioStore.getProgress)
}

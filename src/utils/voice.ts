/** Browser / Native Android (OptimusVoice) Sprachsteuerung (STT), „Hey Optimus“ Wake-Word & Sprachausgabe (TTS). */
import { Capacitor, registerPlugin } from '@capacitor/core'

interface OptimusVoiceNativePlugin {
  isAvailable(): Promise<{ available: boolean; permission: 'granted' | 'denied' | 'prompt' }>
  ensurePermission(): Promise<{ granted: boolean }>
  startListening(options: { lang: string }): Promise<void>
  stopListening(): Promise<void>
  cancelListening(): Promise<void>
  addListener(eventName: 'voicePartial', listener: (data: { text: string }) => void): Promise<{ remove: () => Promise<void> }>
  addListener(eventName: 'voiceFinal', listener: (data: { text: string }) => void): Promise<{ remove: () => Promise<void> }>
  addListener(eventName: 'voiceError', listener: (data: { code: string; message: string }) => void): Promise<{ remove: () => Promise<void> }>
  addListener(eventName: 'voiceEnd', listener: () => void): Promise<{ remove: () => Promise<void> }>
}

const OptimusVoiceNative = registerPlugin<OptimusVoiceNativePlugin>('OptimusVoice')

function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

interface SpeechRecognitionAlternativeLike {
  transcript: string
  confidence: number
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: {
    length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionErrorEventLike {
  error: string
  message?: string
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as SpeechRecognitionCtor | null
}

export function isSpeechRecognitionSupported(): boolean {
  return isNativeAndroid() || getSpeechRecognitionCtor() !== null
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

export function playWakeChime(): void {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const now = ctx.currentTime
    const notes = [587.33, 880] // sanftes D5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.085)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.085)
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.085 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.085)
      osc.stop(now + idx * 0.085 + 0.24)
    })
    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 550)
  } catch {
    /* ignore audio restriction */
  }
}

export interface VoiceListenOptions {
  lang?: string
  onInterim?: (text: string) => void
  onFinal: (text: string) => void
  onError?: (message: string) => void
  onEnd?: () => void
}

function startNativeAndroidListening(opts: VoiceListenOptions): () => void {
  let active = true
  let delivered = false
  const handles: { remove: () => Promise<void> }[] = []

  const cleanup = () => {
    while (handles.length) {
      const h = handles.pop()
      h?.remove().catch(() => {})
    }
  }

  const run = async () => {
    try {
      const p1 = await OptimusVoiceNative.addListener('voicePartial', (data) => {
        if (!active || !data?.text) return
        opts.onInterim?.(data.text)
      })
      const p2 = await OptimusVoiceNative.addListener('voiceFinal', (data) => {
        if (!active || delivered) return
        const txt = (data?.text ?? '').trim()
        if (txt) {
          delivered = true
          opts.onFinal(txt)
        }
      })
      const p3 = await OptimusVoiceNative.addListener('voiceError', (data) => {
        if (!active) return
        opts.onError?.(data?.message || 'Spracherkennung fehlgeschlagen.')
      })
      const p4 = await OptimusVoiceNative.addListener('voiceEnd', () => {
        if (!active) return
        active = false
        cleanup()
        opts.onEnd?.()
      })
      handles.push(p1, p2, p3, p4)

      if (!active) {
        cleanup()
        return
      }
      await OptimusVoiceNative.startListening({ lang: opts.lang ?? 'de-DE' })
    } catch (e) {
      if (!active) return
      active = false
      cleanup()
      const msg = e instanceof Error && e.message ? e.message : 'Mikrofon konnte nicht gestartet werden.'
      opts.onError?.(msg)
      opts.onEnd?.()
    }
  }

  void run()

  return () => {
    if (!active) return
    active = false
    OptimusVoiceNative.stopListening().catch(() => {})
    window.setTimeout(() => cleanup(), 250)
  }
}

export function startVoiceListening(opts: VoiceListenOptions): (() => void) | null {
  // Auf Android immer den nativen SpeechRecognizer verwenden (umgeht WebView-Blockaden!)
  if (isNativeAndroid()) {
    return startNativeAndroidListening(opts)
  }

  const Ctor = getSpeechRecognitionCtor()
  if (!Ctor) {
    opts.onError?.('Spracherkennung wird auf diesem Gerät nicht unterstützt.')
    opts.onEnd?.()
    return null
  }

  let recognition: SpeechRecognitionLike
  try {
    recognition = new Ctor()
  } catch {
    opts.onError?.('Mikrofon konnte nicht gestartet werden.')
    opts.onEnd?.()
    return null
  }

  recognition.lang = opts.lang ?? 'de-DE'
  recognition.continuous = false
  recognition.interimResults = true
  recognition.maxAlternatives = 1

  let finalTranscript = ''
  let delivered = false
  let stoppedByUser = false

  recognition.onresult = (ev) => {
    let interim = ''
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const res = ev.results[i]
      const chunk = res?.[0]?.transcript ?? ''
      if (res.isFinal) {
        finalTranscript += chunk
      } else {
        interim += chunk
      }
    }
    const combined = (finalTranscript + ' ' + interim).trim()
    if (combined) opts.onInterim?.(combined)
  }

  recognition.onerror = (ev) => {
    if (ev.error === 'aborted' && stoppedByUser) return
    if (ev.error === 'no-speech') {
      opts.onError?.('Ich habe nichts gehört. Tipp einfach nochmal aufs Mikrofon.')
    } else if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      opts.onError?.('Mikrofon-Zugriff wurde blockiert. Bitte in den App-Einstellungen erlauben.')
    } else if (ev.error === 'audio-capture') {
      opts.onError?.('Kein Mikrofon gefunden.')
    } else if (ev.error === 'network') {
      opts.onError?.('Spracherkennung braucht kurz eine Internetverbindung (Android-Sprachdienst).')
    } else {
      opts.onError?.('Spracherkennung fehlgeschlagen.')
    }
  }

  recognition.onend = () => {
    const cleaned = finalTranscript.trim()
    if (cleaned && !delivered) {
      delivered = true
      opts.onFinal(cleaned)
    }
    opts.onEnd?.()
  }

  try {
    recognition.start()
  } catch {
    opts.onError?.('Mikrofon wird bereits verwendet oder wurde blockiert.')
    opts.onEnd?.()
    return null
  }

  return () => {
    stoppedByUser = true
    try {
      recognition.stop()
    } catch {
      /* ignore */
    }
  }
}

export interface WakeWordOptions {
  lang?: string
  onWake: (commandAfterWake: string) => void
  onError?: (message: string) => void
}

const WAKE_REGEX = /\b(?:hey|hi|hallo|ok|okay|he|ey)?\s*optimus\b[,:;.!?]?\s*(.*)$/i

/**
 * Kontinuierlicher „Hey Optimus“-Zuhör-Modus (aktiv, solange die App geöffnet ist).
 * Auf Android nutzt er das native OptimusVoice-Plugin; im Browser Web Speech API.
 */
export function startWakeWordListener(opts: WakeWordOptions): (() => void) | null {
  if (isNativeAndroid()) {
    let stopped = false
    let permissionBlocked = false
    let restartTimer: number | null = null
    let lastTriggerAt = 0
    const handles: { remove: () => Promise<void> }[] = []

    const clearTimer = () => {
      if (restartTimer !== null) {
        window.clearTimeout(restartTimer)
        restartTimer = null
      }
    }
    const cleanup = () => {
      while (handles.length) {
        const h = handles.pop()
        h?.remove().catch(() => {})
      }
    }
    const schedule = (delayMs: number) => {
      if (stopped || permissionBlocked) return
      clearTimer()
      restartTimer = window.setTimeout(() => {
        if (!stopped && !permissionBlocked) {
          OptimusVoiceNative.startListening({ lang: opts.lang ?? 'de-DE' }).catch(() => schedule(2000))
        }
      }, delayMs)
    }

    const handleText = (text: string, isFinal: boolean) => {
      if (stopped) return
      const m = text.match(WAKE_REGEX)
      if (!m) return
      const trailing = (m[1] ?? '').trim()
      if (trailing.length > 0 && !isFinal) return
      const now = Date.now()
      if (now - lastTriggerAt < 2200) return
      lastTriggerAt = now
      stopped = true
      clearTimer()
      cleanup()
      OptimusVoiceNative.cancelListening().catch(() => {})
      opts.onWake(trailing)
    }

    const setup = async () => {
      try {
        const perm = await OptimusVoiceNative.ensurePermission()
        if (stopped) return
        if (!perm.granted) {
          permissionBlocked = true
          opts.onError?.('Mikrofon-Berechtigung fehlt – „Hey Optimus“ wurde pausiert.')
          return
        }
        const p1 = await OptimusVoiceNative.addListener('voicePartial', (d) => handleText(d?.text ?? '', false))
        const p2 = await OptimusVoiceNative.addListener('voiceFinal', (d) => handleText(d?.text ?? '', true))
        const p3 = await OptimusVoiceNative.addListener('voiceError', (d) => {
          if (stopped) return
          if (d?.code === 'not-allowed') {
            permissionBlocked = true
            opts.onError?.(d.message)
          } else {
            schedule(d?.code === 'no-speech' ? 900 : 2000)
          }
        })
        const p4 = await OptimusVoiceNative.addListener('voiceEnd', () => {
          if (!stopped && !permissionBlocked) schedule(750)
        })
        handles.push(p1, p2, p3, p4)
        if (!stopped) await OptimusVoiceNative.startListening({ lang: opts.lang ?? 'de-DE' })
      } catch {
        if (!stopped) schedule(2200)
      }
    }

    void setup()

    return () => {
      stopped = true
      clearTimer()
      cleanup()
      OptimusVoiceNative.cancelListening().catch(() => {})
    }
  }

  const Ctor = getSpeechRecognitionCtor()
  if (!Ctor) return null

  let stopped = false
  let restartTimer: number | null = null
  let lastTriggerAt = 0
  let current: SpeechRecognitionLike | null = null
  let permissionBlocked = false

  const clearTimer = () => {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer)
      restartTimer = null
    }
  }

  const scheduleRestart = (delayMs: number) => {
    if (stopped || permissionBlocked) return
    clearTimer()
    restartTimer = window.setTimeout(() => {
      if (!stopped && !permissionBlocked) launch()
    }, delayMs)
  }

  const launch = () => {
    if (stopped || permissionBlocked) return
    let rec: SpeechRecognitionLike
    try {
      rec = new Ctor()
    } catch {
      scheduleRestart(1800)
      return
    }
    current = rec
    rec.lang = opts.lang ?? 'de-DE'
    rec.continuous = true
    rec.interimResults = true
    rec.maxAlternatives = 1

    rec.onresult = (ev) => {
      if (stopped) return
      let latest = ''
      let isFinal = false
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i]
        const chunk = res?.[0]?.transcript ?? ''
        latest += ' ' + chunk
        if (res.isFinal) isFinal = true
      }
      const text = latest.trim()
      if (!text) return
      const m = text.match(WAKE_REGEX)
      if (!m) return

      const trailing = (m[1] ?? '').trim()
      const now = Date.now()
      if (now - lastTriggerAt < 2200) return

      if (trailing.length > 0 && !isFinal) return

      lastTriggerAt = now
      stopped = true
      clearTimer()
      try {
        rec.stop()
      } catch {
        /* ignore */
      }
      opts.onWake(trailing)
    }

    rec.onerror = (ev) => {
      if (stopped) return
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        permissionBlocked = true
        opts.onError?.('Mikrofon-Zugriff blockiert – „Hey Optimus“ wurde pausiert.')
        return
      }
      if (ev.error === 'no-speech' || ev.error === 'aborted') {
        scheduleRestart(500)
      } else {
        scheduleRestart(1600)
      }
    }

    rec.onend = () => {
      if (!stopped && !permissionBlocked) {
        scheduleRestart(450)
      }
    }

    try {
      rec.start()
    } catch {
      scheduleRestart(1500)
    }
  }

  launch()

  return () => {
    stopped = true
    clearTimer()
    try {
      current?.abort()
    } catch {
      /* ignore */
    }
    current = null
  }
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, 'Code-Beispiel.')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/[#_>~]/g, '')
    .replace(/•|·|→|✦|✓|×/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420)
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    /* ignore */
  }
}

export function speakText(raw: string, enabled: boolean, onDone?: () => void): void {
  if (!enabled || !isSpeechSynthesisSupported()) {
    onDone?.()
    return
  }
  const text = cleanTextForSpeech(raw)
  if (!text) {
    onDone?.()
    return
  }
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'de-DE'
    utter.rate = 1.04
    utter.pitch = 1.0

    const voices = window.speechSynthesis.getVoices?.() ?? []
    const deVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('de'))
    if (deVoice) utter.voice = deVoice

    if (onDone) {
      utter.onend = () => onDone()
      utter.onerror = () => onDone()
    }

    window.speechSynthesis.speak(utter)
  } catch {
    onDone?.()
  }
}

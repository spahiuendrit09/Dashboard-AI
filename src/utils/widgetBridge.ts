import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface WidgetSnapshotPayload {
  optimusSub: string
  musicTitle: string
  musicArtist: string
  musicPlaying: boolean
  musicShuffle: boolean
  musicRepeat: 'off' | 'all' | 'one'
  musicProgress: number
  musicPosMs: number
  musicDurMs: number
  calHeader: string
  calLine1: string
  calLine2: string
  calLine3: string
  marketValue: string
  marketChange: string
  marketUp: boolean
  marketTickers: string
  glassTheme?: 'oled' | 'crystal'
  widgetFloating?: boolean
}

export interface MediaSessionPayload {
  title: string
  artist: string
  album: string
  playing: boolean
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  positionMs: number
  durationMs: number
}

export interface NativeMediaActionEvent {
  action: string
  value?: number
}

interface WidgetBridgeNativePlugin {
  updateWidgets(payload: WidgetSnapshotPayload): Promise<void>
  getPendingAction(): Promise<{ action: string }>
}

interface MediaBridgeNativePlugin {
  updateMedia(payload: MediaSessionPayload): Promise<void>
  stopMedia(): Promise<void>
  addListener(
    eventName: 'mediaAction',
    listenerFunc: (event: NativeMediaActionEvent) => void,
  ): Promise<PluginListenerHandle>
}

const WidgetBridge = registerPlugin<WidgetBridgeNativePlugin>('WidgetBridge')
const MediaBridge = registerPlugin<MediaBridgeNativePlugin>('MediaBridge')

const isAndroidNative = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export async function syncAndroidHomeWidgets(payload: WidgetSnapshotPayload): Promise<void> {
  if (!isAndroidNative()) return
  try {
    await WidgetBridge.updateWidgets(payload)
  } catch {
    /* ignore if widget bridge unavailable */
  }
}

export async function consumePendingWidgetAction(): Promise<string> {
  if (!isAndroidNative()) return ''
  try {
    const res = await WidgetBridge.getPendingAction()
    return res?.action ?? ''
  } catch {
    return ''
  }
}

export async function syncAndroidMediaSession(payload: MediaSessionPayload): Promise<void> {
  if (!isAndroidNative()) return
  try {
    await MediaBridge.updateMedia(payload)
  } catch {
    /* ignore if media bridge unavailable */
  }
}

export async function stopAndroidMediaSession(): Promise<void> {
  if (!isAndroidNative()) return
  try {
    await MediaBridge.stopMedia()
  } catch {
    /* ignore if media bridge unavailable */
  }
}

export function subscribeAndroidMediaActions(
  handler: (event: NativeMediaActionEvent) => void,
): () => void {
  if (!isAndroidNative()) return () => {}
  let handle: PluginListenerHandle | null = null
  let cancelled = false
  void MediaBridge.addListener('mediaAction', handler)
    .then((h) => {
      if (cancelled) {
        void h.remove()
      } else {
        handle = h
      }
    })
    .catch(() => {})
  return () => {
    cancelled = true
    if (handle) void handle.remove()
  }
}

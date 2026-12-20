import { Capacitor, registerPlugin } from '@capacitor/core'

export interface WidgetSnapshotPayload {
  optimusSub: string
  musicTitle: string
  musicArtist: string
  musicPlaying: boolean
  calHeader: string
  calLine1: string
  calLine2: string
  calLine3: string
  marketValue: string
  marketChange: string
  marketUp: boolean
  marketTickers: string
}

interface WidgetBridgeNativePlugin {
  updateWidgets(payload: WidgetSnapshotPayload): Promise<void>
  getPendingAction(): Promise<{ action: string }>
}

const WidgetBridge = registerPlugin<WidgetBridgeNativePlugin>('WidgetBridge')

export async function syncAndroidHomeWidgets(payload: WidgetSnapshotPayload): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return
  try {
    await WidgetBridge.updateWidgets(payload)
  } catch {
    /* ignore if widget bridge unavailable */
  }
}

export async function consumePendingWidgetAction(): Promise<string> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return ''
  try {
    const res = await WidgetBridge.getPendingAction()
    return res?.action ?? ''
  } catch {
    return ''
  }
}

/**
 * Lokale Handy-Benachrichtigungen über @capacitor/local-notifications (Android APK)
 * mit automatischem Web-Notification-Fallback im Browser.
 */

import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { CalendarEvent, Exam, Homework, NotificationSettings, Task } from '../types'

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  calendar: true,
  exams: true,
  homework: true,
  tasks: false,
  focus: true,
  leadMinutes: 15,
}

const CHANNEL_ID = 'optimus-reminders'
const BASE_ID = 10000
const MAX_SCHEDULED = 45

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export function hasNotificationSupport(): boolean {
  if (isNative()) return true
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function ensureNotificationChannel(): Promise<void> {
  if (!isNative()) return
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Optimus Erinnerungen',
      description: 'Kalender-, Prüfungs-, Hausaufgaben- und Fokus-Benachrichtigungen',
      importance: 4,
      visibility: 1,
      vibration: true,
    })
  } catch {
    /* ignore older Android versions */
  }
}

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (isNative()) {
    try {
      await ensureNotificationChannel()
      const check = await LocalNotifications.checkPermissions()
      if (check.display === 'granted') return 'granted'
      const req = await LocalNotifications.requestPermissions()
      return req.display === 'granted' ? 'granted' : 'denied'
    } catch {
      return 'denied'
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  try {
    const res = await Notification.requestPermission()
    return res === 'granted' ? 'granted' : 'denied'
  } catch {
    return 'denied'
  }
}

export async function getNotificationPermissionState(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  if (isNative()) {
    try {
      const check = await LocalNotifications.checkPermissions()
      if (check.display === 'granted') return 'granted'
      if (check.display === 'denied') return 'denied'
      return 'prompt'
    } catch {
      return 'unsupported'
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  return 'prompt'
}

export async function sendInstantNotification(title: string, body: string): Promise<boolean> {
  if (isNative()) {
    try {
      await ensureNotificationChannel()
      const perm = await LocalNotifications.checkPermissions()
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions()
        if (req.display !== 'granted') return false
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 99000 + Math.floor(Math.random() * 900),
            title,
            body,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 800), allowWhileIdle: true },
          },
        ],
      })
      return true
    } catch {
      return false
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (Notification.permission !== 'granted') return false
  try {
    new Notification(title, { body })
    return true
  } catch {
    return false
  }
}

function parseLocalDateTime(ymd: string, hhmm?: string, fallbackHour = 8, fallbackMin = 0): Date | null {
  const parts = ymd.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null
  let h = fallbackHour
  let m = fallbackMin
  if (hhmm && /^\d{2}:\d{2}$/.test(hhmm)) {
    const tp = hhmm.split(':').map(Number)
    if (Number.isFinite(tp[0]) && Number.isFinite(tp[1])) {
      h = tp[0]
      m = tp[1]
    }
  }
  return new Date(parts[0], parts[1] - 1, parts[2], h, m, 0, 0)
}

interface PendingReminder {
  at: Date
  title: string
  body: string
}

export async function syncScheduledNotifications(params: {
  events: CalendarEvent[]
  exams: Exam[]
  homework: Homework[]
  tasks: Task[]
  settings: NotificationSettings
}): Promise<number> {
  if (!isNative()) return 0

  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') return 0

    // Alte Erinnerungen sauber entfernen (nur unser ID-Bereich)
    const pending = await LocalNotifications.getPending()
    const ours = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 1000)
    if (ours.length) {
      await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) })
    }

    if (!params.settings.enabled) return 0

    await ensureNotificationChannel()
    const now = Date.now()
    const horizon = now + 14 * 24 * 60 * 60 * 1000
    const reminders: PendingReminder[] = []
    const leadMs = Math.max(0, params.settings.leadMinutes ?? 15) * 60 * 1000

    if (params.settings.calendar) {
      for (const ev of params.events) {
        const dt = parseLocalDateTime(ev.date, ev.startTime, 8, 0)
        if (!dt) continue
        const at = new Date(dt.getTime() - (ev.startTime ? leadMs : 0))
        if (at.getTime() > now + 5000 && at.getTime() <= horizon) {
          reminders.push({
            at,
            title: ev.startTime ? `Termin in ${params.settings.leadMinutes} Min.` : 'Termin heute',
            body: `${ev.title}${ev.startTime ? ` · ${ev.startTime} Uhr` : ''}`,
          })
        }
      }
    }

    if (params.settings.exams) {
      for (const ex of params.exams) {
        const morning = parseLocalDateTime(ex.date, '07:30')
        if (morning && morning.getTime() > now + 5000 && morning.getTime() <= horizon) {
          reminders.push({
            at: morning,
            title: `Heute: ${ex.subject}`,
            body: `${ex.title} — viel Erfolg!`,
          })
        }
        if (morning) {
          const eve = new Date(morning.getTime())
          eve.setDate(eve.getDate() - 1)
          eve.setHours(18, 0, 0, 0)
          if (eve.getTime() > now + 5000 && eve.getTime() <= horizon) {
            reminders.push({
              at: eve,
              title: `Morgen Prüfung: ${ex.subject}`,
              body: `${ex.title}${ex.topic ? ` (${ex.topic})` : ''}`,
            })
          }
        }
      }
    }

    if (params.settings.homework) {
      for (const hw of params.homework) {
        if (hw.done || !hw.due) continue
        const dueDt = parseLocalDateTime(hw.due, '17:00')
        if (!dueDt) continue
        dueDt.setDate(dueDt.getDate() - 1)
        if (dueDt.getTime() > now + 5000 && dueDt.getTime() <= horizon) {
          reminders.push({
            at: dueDt,
            title: `Hausaufgabe morgen (${hw.subject})`,
            body: hw.title,
          })
        }
      }
    }

    if (params.settings.tasks) {
      for (const t of params.tasks) {
        if (t.done || !t.due) continue
        const dueDt = parseLocalDateTime(t.due, '09:00')
        if (dueDt && dueDt.getTime() > now + 5000 && dueDt.getTime() <= horizon) {
          reminders.push({
            at: dueDt,
            title: 'Aufgabe fällig heute',
            body: t.title,
          })
        }
      }
    }

    const sorted = reminders
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .slice(0, MAX_SCHEDULED)

    if (!sorted.length) return 0

    await LocalNotifications.schedule({
      notifications: sorted.map((r, idx) => ({
        id: BASE_ID + idx,
        title: r.title,
        body: r.body,
        channelId: CHANNEL_ID,
        schedule: { at: r.at, allowWhileIdle: true },
      })),
    })

    return sorted.length
  } catch {
    return 0
  }
}

export async function notifyFocusDone(minutes: number, phase: 'focus' | 'break', enabled: boolean): Promise<void> {
  if (!enabled) return
  await sendInstantNotification(
    phase === 'focus' ? 'Fokus-Einheit abgeschlossen!' : 'Pause vorbei',
    phase === 'focus'
      ? `Stark! Du hast ${minutes} Minuten fokussiert gearbeitet.`
      : 'Bereit für die nächste Runde?',
  )
}

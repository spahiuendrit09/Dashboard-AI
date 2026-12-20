import { useSyncExternalStore } from 'react'

export interface UserProfile {
  id: string
  name: string
  color: string
  pinHash?: string
  createdAt: number
}

const REGISTRY_KEY = 'ws-profiles-registry-v1'
const ACTIVE_KEY = 'ws-profiles-active-v1'

export const DEFAULT_PROFILE_ID = 'default'

const DEFAULT_PROFILE: UserProfile = {
  id: DEFAULT_PROFILE_ID,
  name: 'Mein Bereich',
  color: '#8b7bff',
  createdAt: 0,
}

export const PROFILE_COLORS = ['#8b7bff', '#38bdf8', '#4ade80', '#f472b6', '#fbbf24', '#fb7185', '#2dd4bf']

interface ProfileState {
  profiles: UserProfile[]
  activeId: string
  locked: boolean
}

type Listener = () => void
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((fn) => fn())

function loadInitialProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    /* ignore */
  }
  return [DEFAULT_PROFILE]
}

function loadInitialActiveId(profiles: UserProfile[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_KEY)
    if (saved && profiles.some((p) => p.id === saved)) return saved
  } catch {
    /* ignore */
  }
  return profiles[0]?.id ?? DEFAULT_PROFILE_ID
}

const initialProfiles = loadInitialProfiles()
const initialActiveId = loadInitialActiveId(initialProfiles)
const initialActiveProfile = initialProfiles.find((p) => p.id === initialActiveId) ?? initialProfiles[0]

let state: ProfileState = {
  profiles: initialProfiles,
  activeId: initialActiveId,
  locked: Boolean(initialActiveProfile?.pinHash),
}

function persistRegistry() {
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(state.profiles))
    localStorage.setItem(ACTIVE_KEY, state.activeId)
  } catch {
    /* ignore quota */
  }
}

export async function hashProfilePin(profileId: string, pin: string): Promise<string> {
  const input = `${profileId}::ws-pin::${pin.trim()}`
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = new TextEncoder().encode(input)
      const digest = await crypto.subtle.digest('SHA-256', buf)
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    }
  } catch {
    /* fallback below */
  }
  // Simple deterministic fallback for older non-secure WebView contexts
  let h = 5381
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i)
  }
  return `fb-${(h >>> 0).toString(16)}`
}

/**
 * Erzeugt den isolierten localStorage-Schlüssel für das aktive Profil.
 * Das Standardprofil ('default') behält exakt die alten `ws-*` Keys (0 Datenverlust).
 * Jedes weitere Profil erhält seinen eigenen abgeschotteten Namensraum `ws-p:<id>:<key>`.
 */
export function profileStorageKey(baseKey: string, profileId: string = state.activeId): string {
  if (!profileId || profileId === DEFAULT_PROFILE_ID) return baseKey
  return `ws-p:${profileId}:${baseKey}`
}

export function deleteProfileLocalStorage(profileId: string) {
  if (!profileId || profileId === DEFAULT_PROFILE_ID) return
  const prefix = `ws-p:${profileId}:`
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(prefix)) keysToRemove.push(k)
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}

export const profileStore = {
  getState: () => state,
  getActiveProfile: () => state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0] ?? DEFAULT_PROFILE,
  subscribe: (listener: Listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  async createProfile(name: string, color: string, pin?: string): Promise<UserProfile> {
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID().slice(0, 8)
        : `${Date.now().toString(36)}`
    const pinHash = pin && pin.trim().length >= 4 ? await hashProfilePin(id, pin) : undefined
    const profile: UserProfile = {
      id,
      name: name.trim() || 'Neues Profil',
      color,
      ...(pinHash ? { pinHash } : {}),
      createdAt: Date.now(),
    }
    state = {
      profiles: [...state.profiles, profile],
      activeId: id,
      locked: false,
    }
    persistRegistry()
    emit()
    return profile
  },

  switchProfile(profileId: string) {
    const target = state.profiles.find((p) => p.id === profileId)
    if (!target) return
    state = {
      ...state,
      activeId: target.id,
      locked: Boolean(target.pinHash),
    }
    persistRegistry()
    emit()
  },

  async verifyAndUnlock(pin: string, profileId: string = state.activeId): Promise<boolean> {
    const target = state.profiles.find((p) => p.id === profileId)
    if (!target) return false
    if (!target.pinHash) {
      state = { ...state, activeId: target.id, locked: false }
      persistRegistry()
      emit()
      return true
    }
    const candidate = await hashProfilePin(target.id, pin)
    if (candidate === target.pinHash) {
      state = { ...state, activeId: target.id, locked: false }
      persistRegistry()
      emit()
      return true
    }
    return false
  },

  lock() {
    const active = state.profiles.find((p) => p.id === state.activeId)
    if (!active?.pinHash) return
    state = { ...state, locked: true }
    emit()
  },

  updateProfile(profileId: string, patch: Partial<Pick<UserProfile, 'name' | 'color'>>) {
    state = {
      ...state,
      profiles: state.profiles.map((p) => (p.id === profileId ? { ...p, ...patch } : p)),
    }
    persistRegistry()
    emit()
  },

  async setProfilePin(profileId: string, pin: string | null): Promise<void> {
    const pinHash = pin && pin.trim().length >= 4 ? await hashProfilePin(profileId, pin) : undefined
    state = {
      ...state,
      profiles: state.profiles.map((p) => {
        if (p.id !== profileId) return p
        const next: UserProfile = { id: p.id, name: p.name, color: p.color, createdAt: p.createdAt }
        if (pinHash) next.pinHash = pinHash
        return next
      }),
    }
    persistRegistry()
    emit()
  },

  deleteProfile(profileId: string) {
    if (profileId === DEFAULT_PROFILE_ID) return
    deleteProfileLocalStorage(profileId)
    const remaining = state.profiles.filter((p) => p.id !== profileId)
    const safeList = remaining.length ? remaining : [DEFAULT_PROFILE]
    const nextActive = state.activeId === profileId ? safeList[0].id : state.activeId
    const nextActiveObj = safeList.find((p) => p.id === nextActive)
    state = {
      profiles: safeList,
      activeId: nextActive,
      locked: Boolean(nextActiveObj?.pinHash && state.activeId === profileId),
    }
    persistRegistry()
    emit()
  },
}

export function useProfileState() {
  return useSyncExternalStore(profileStore.subscribe, profileStore.getState, profileStore.getState)
}

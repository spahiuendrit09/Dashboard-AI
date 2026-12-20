/**
 * Lokale, 100% private IndexedDB-Musikbibliothek (pro Gerät isoliert).
 * Es werden niemals MP3-Dateien an einen Server gesendet.
 * Metadaten werden getrennt von den Audio-Blobs gespeichert, damit die
 * Ordner- und Titellisten blitzschnell laden und wenig RAM verbrauchen.
 */

export interface LocalTrackMeta {
  id: string
  title: string
  artist: string
  folder: string
  fileName: string
  mimeType: string
  size: number
  duration: number
  createdAt: number
}

interface LocalTrackBlob {
  id: string
  blob: Blob
}

const DEFAULT_DB_NAME = 'ws-local-music-v1'
const DB_VERSION = 1
const META_STORE = 'tracks_meta'
const BLOB_STORE = 'tracks_blob'

let activeProfileId = 'default'
let dbPromise: Promise<IDBDatabase> | null = null
let activeDbInstance: IDBDatabase | null = null

function dbNameForProfile(profileId: string): string {
  return !profileId || profileId === 'default' ? DEFAULT_DB_NAME : `ws-local-music-p-${profileId}`
}

export function setActiveMusicProfile(profileId: string) {
  const safe = profileId || 'default'
  if (safe === activeProfileId) return
  activeProfileId = safe
  if (activeDbInstance) {
    try { activeDbInstance.close() } catch { /* ignore */ }
    activeDbInstance = null
  }
  dbPromise = null
}

export function deleteMusicDatabase(profileId: string): Promise<void> {
  if (!profileId || profileId === 'default') return Promise.resolve()
  const name = dbNameForProfile(profileId)
  if (profileId === activeProfileId && activeDbInstance) {
    try { activeDbInstance.close() } catch { /* ignore */ }
    activeDbInstance = null
    dbPromise = null
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(name)
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    } catch {
      resolve()
    }
  })
}

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  const dbName = dbNameForProfile(activeProfileId)
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(META_STORE)) {
        const meta = db.createObjectStore(META_STORE, { keyPath: 'id' })
        meta.createIndex('folder', 'folder', { unique: false })
        meta.createIndex('createdAt', 'createdAt', { unique: false })
      }
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => {
      activeDbInstance = req.result
      resolve(req.result)
    }
    req.onerror = () => {
      dbPromise = null
      reject(req.error ?? new Error('IndexedDB konnte nicht geöffnet werden.'))
    }
  })
  return dbPromise
}

function cleanTrackTitle(fileName: string): { title: string; artist: string } {
  const withoutExt = fileName.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
  const parts = withoutExt.split(/\s+-\s+/)
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim() || withoutExt,
    }
  }
  return { artist: 'Lokale Datei', title: withoutExt || 'Unbenannter Titel' }
}

function probeDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    let done = false
    const finish = (sec: number) => {
      if (done) return
      done = true
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(sec) && sec > 0 ? sec : 0)
    }
    const timer = window.setTimeout(() => finish(0), 2500)
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer)
      finish(audio.duration)
    }
    audio.onerror = () => {
      window.clearTimeout(timer)
      finish(0)
    }
    audio.src = url
  })
}

export async function listTrackMeta(): Promise<LocalTrackMeta[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readonly')
    const store = tx.objectStore(META_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const items = (req.result as LocalTrackMeta[]) ?? []
      items.sort((a, b) => b.createdAt - a.createdAt)
      resolve(items)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function getTrackBlob(id: string): Promise<Blob | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readonly')
    const req = tx.objectStore(BLOB_STORE).get(id)
    req.onsuccess = () => {
      const rec = req.result as LocalTrackBlob | undefined
      resolve(rec?.blob ?? null)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function importAudioFiles(
  files: File[],
  defaultFolder: string,
  preserveRelativeFolder: boolean,
): Promise<LocalTrackMeta[]> {
  const audioFiles = files.filter((f) => {
    const typeOk = f.type.startsWith('audio/')
    const extOk = /\.(mp3|m4a|wav|ogg|flac|aac|opus|webm)$/i.test(f.name)
    return typeOk || extOk
  })
  if (audioFiles.length === 0) return []

  const db = await openDb()
  const created: LocalTrackMeta[] = []
  const now = Date.now()

  for (let i = 0; i < audioFiles.length; i++) {
    const file = audioFiles[i]
    let folder = defaultFolder.trim() || 'Meine Musik'
    if (preserveRelativeFolder) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || ''
      const segs = rel.split('/').filter(Boolean)
      if (segs.length >= 2) folder = segs[segs.length - 2].trim() || folder
    }

    const { title, artist } = cleanTrackTitle(file.name)
    const duration = await probeDuration(file)
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

    const meta: LocalTrackMeta = {
      id,
      title,
      artist,
      folder,
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      size: file.size,
      duration,
      createdAt: now + i,
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite')
      tx.objectStore(META_STORE).put(meta)
      tx.objectStore(BLOB_STORE).put({ id, blob: file } satisfies LocalTrackBlob)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })

    created.push(meta)
  }

  return created
}

export async function updateTrackMeta(id: string, patch: Partial<Pick<LocalTrackMeta, 'title' | 'artist' | 'folder'>>): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readwrite')
    const store = tx.objectStore(META_STORE)
    const getReq = store.get(id)
    getReq.onsuccess = () => {
      const current = getReq.result as LocalTrackMeta | undefined
      if (!current) {
        resolve()
        return
      }
      store.put({ ...current, ...patch })
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteTrackById(id: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite')
    tx.objectStore(META_STORE).delete(id)
    tx.objectStore(BLOB_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function renameMusicFolder(oldName: string, newName: string): Promise<void> {
  const clean = newName.trim()
  if (!clean || clean === oldName) return
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readwrite')
    const store = tx.objectStore(META_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const items = (req.result as LocalTrackMeta[]) ?? []
      items.forEach((item) => {
        if (item.folder === oldName) {
          store.put({ ...item, folder: clean })
        }
      })
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteMusicFolder(folderName: string): Promise<string[]> {
  const db = await openDb()
  const removedIds: string[] = []
  return new Promise((resolve, reject) => {
    const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite')
    const metaStore = tx.objectStore(META_STORE)
    const blobStore = tx.objectStore(BLOB_STORE)
    const req = metaStore.getAll()
    req.onsuccess = () => {
      const items = (req.result as LocalTrackMeta[]) ?? []
      items.forEach((item) => {
        if (item.folder === folderName) {
          removedIds.push(item.id)
          metaStore.delete(item.id)
          blobStore.delete(item.id)
        }
      })
    }
    tx.oncomplete = () => resolve(removedIds)
    tx.onerror = () => reject(tx.error)
  })
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const total = Math.floor(seconds)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1).replace('.', ',')} MB`
  return `${Math.round(bytes / 1024)} KB`
}

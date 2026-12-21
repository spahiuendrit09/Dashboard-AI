/**
 * Lokale, 100% private IndexedDB-Musikbibliothek (pro Gerät isoliert).
 * Metadaten werden getrennt von den Audio-Blobs gespeichert UND im Speicher gecacht,
 * damit die Musikbibliothek sofort lädt und auch bei vielen MP3s nicht laggt.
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
let metaCache: LocalTrackMeta[] | null = null
let metaCacheProfile = ''

function dbNameForProfile(profileId: string): string {
  return !profileId || profileId === 'default' ? DEFAULT_DB_NAME : `ws-local-music-p-${profileId}`
}

export function setActiveMusicProfile(profileId: string) {
  const safe = profileId || 'default'
  if (safe === activeProfileId) return
  activeProfileId = safe
  metaCache = null
  metaCacheProfile = ''
  if (activeDbInstance) {
    try { activeDbInstance.close() } catch { /* ignore */ }
    activeDbInstance = null
  }
  dbPromise = null
}

export function getCachedTrackMeta(): LocalTrackMeta[] | null {
  return metaCacheProfile === activeProfileId ? metaCache : null
}

export function deleteMusicDatabase(profileId: string): Promise<void> {
  if (!profileId || profileId === 'default') return Promise.resolve()
  const name = dbNameForProfile(profileId)
  if (profileId === activeProfileId) {
    metaCache = null
    metaCacheProfile = ''
    if (activeDbInstance) {
      try { activeDbInstance.close() } catch { /* ignore */ }
      activeDbInstance = null
      dbPromise = null
    }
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

function probeDurationFast(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio()
    let done = false
    const finish = (sec: number) => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      audio.onloadedmetadata = null
      audio.onerror = null
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(sec) && sec > 0 ? sec : 0)
    }
    const timer = window.setTimeout(() => finish(0), 1200)
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => finish(audio.duration)
    audio.onerror = () => finish(0)
    audio.src = url
  })
}

export async function listTrackMeta(forceRefresh = false): Promise<LocalTrackMeta[]> {
  if (!forceRefresh && metaCache && metaCacheProfile === activeProfileId) {
    return metaCache
  }
  const db = await openDb()
  const profileSnapshot = activeProfileId
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, 'readonly')
    const store = tx.objectStore(META_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const items = (req.result as LocalTrackMeta[]) ?? []
      items.sort((a, b) => b.createdAt - a.createdAt)
      if (profileSnapshot === activeProfileId) {
        metaCache = items
        metaCacheProfile = profileSnapshot
      }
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
  onProgress?: (done: number, total: number) => void,
  onDurationResolved?: (id: string, duration: number) => void,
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
  const BATCH_SIZE = 8

  // Sofortiger Batch-Import OHNE blockierendes Audio-Laden pro Datei!
  for (let start = 0; start < audioFiles.length; start += BATCH_SIZE) {
    const slice = audioFiles.slice(start, start + BATCH_SIZE)
    const batchItems: { meta: LocalTrackMeta; file: File }[] = slice.map((file, idx) => {
      let folder = defaultFolder.trim() || 'Meine Musik'
      if (preserveRelativeFolder) {
        const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || ''
        const segs = rel.split('/').filter(Boolean)
        if (segs.length >= 2) folder = segs[segs.length - 2].trim() || folder
      }
      const { title, artist } = cleanTrackTitle(file.name)
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      return {
        file,
        meta: {
          id,
          title,
          artist,
          folder,
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          size: file.size,
          duration: 0,
          createdAt: now + start + idx,
        },
      }
    })

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite')
      const metaStore = tx.objectStore(META_STORE)
      const blobStore = tx.objectStore(BLOB_STORE)
      for (const item of batchItems) {
        metaStore.put(item.meta)
        blobStore.put({ id: item.meta.id, blob: item.file } satisfies LocalTrackBlob)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })

    for (const item of batchItems) created.push(item.meta)
    onProgress?.(created.length, audioFiles.length)
    // UI kurz atmen lassen -> kein Einfrieren bei großen Ordnern
    await new Promise((r) => window.setTimeout(r, 0))
  }

  // In-Memory-Cache direkt aktualisieren
  if (metaCache && metaCacheProfile === activeProfileId) {
    metaCache = [...created, ...metaCache].sort((a, b) => b.createdAt - a.createdAt)
  }

  // Songlängen leise im Hintergrund nachladen (einzeln, ohne UI-Lag)
  if (created.length <= 80) {
    const queue = created.map((m, i) => ({ id: m.id, file: audioFiles[i] }))
    void (async () => {
      for (const entry of queue) {
        if (!entry.file) continue
        const sec = await probeDurationFast(entry.file)
        if (sec > 0) {
          await updateTrackDuration(entry.id, sec).catch(() => {})
          onDurationResolved?.(entry.id, sec)
        }
        await new Promise((r) => window.setTimeout(r, 40))
      }
    })()
  }

  return created
}

export async function updateTrackDuration(id: string, duration: number): Promise<void> {
  if (!Number.isFinite(duration) || duration <= 0) return
  if (metaCache && metaCacheProfile === activeProfileId) {
    metaCache = metaCache.map((t) => (t.id === id ? { ...t, duration } : t))
  }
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
      if (Math.abs((current.duration || 0) - duration) >= 1) {
        store.put({ ...current, duration })
      }
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function updateTrackMeta(id: string, patch: Partial<Pick<LocalTrackMeta, 'title' | 'artist' | 'folder'>>): Promise<void> {
  if (metaCache && metaCacheProfile === activeProfileId) {
    metaCache = metaCache.map((t) => (t.id === id ? { ...t, ...patch } : t))
  }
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
  if (metaCache && metaCacheProfile === activeProfileId) {
    metaCache = metaCache.filter((t) => t.id !== id)
  }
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
  if (metaCache && metaCacheProfile === activeProfileId) {
    metaCache = metaCache.map((t) => (t.folder === oldName ? { ...t, folder: clean } : t))
  }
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
    tx.oncomplete = () => {
      if (metaCache && metaCacheProfile === activeProfileId && removedIds.length) {
        const set = new Set(removedIds)
        metaCache = metaCache.filter((t) => !set.has(t.id))
      }
      resolve(removedIds)
    }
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
